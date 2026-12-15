#!/usr/bin/env python3
"""v9.681: tests for the embedded helper server's active network endpoints.
Usage: python3 tests/v9681_server.py /path/to/extracted_server.py
No external network access: test TCP servers run on 127.0.0.1 and ftplib is faked."""
import base64, json, socket, sys, threading, time, types
from http.server import ThreadingHTTPServer
from urllib.error import HTTPError
from urllib.request import Request, urlopen

SRC = sys.argv[1]
ns = {'__name__': 'hugin_test'}
exec(compile(open(SRC, encoding='utf-8').read(), SRC, 'exec'), ns)


def free_port():
    s = socket.socket()
    s.bind(('127.0.0.1', 0))
    p = s.getsockname()[1]
    s.close()
    return p


stop = threading.Event()


def start_tcp_server(handler):
    srv = socket.socket()
    srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    srv.bind(('127.0.0.1', 0))
    srv.listen(20)
    port = srv.getsockname()[1]

    def loop():
        srv.settimeout(0.2)
        while not stop.is_set():
            try:
                c, _ = srv.accept()
            except socket.timeout:
                continue
            except OSError:
                break
            threading.Thread(target=handler, args=(c,), daemon=True).start()

    threading.Thread(target=loop, daemon=True).start()
    return srv, port


def raw_handler(c):
    try:
        c.sendall(b'220 Hugin test FTP ready\r\n')
        time.sleep(0.05)
    except Exception:
        pass
    finally:
        try:
            c.close()
        except Exception:
            pass


def http_handler(c):
    try:
        c.settimeout(1.0)
        try:
            c.recv(4096)
        except Exception:
            pass
        c.sendall(b'HTTP/1.1 200 OK\r\nServer: TestHTTP\r\nContent-Length: 0\r\nConnection: close\r\n\r\n')
    except Exception:
        pass
    finally:
        try:
            c.close()
        except Exception:
            pass


class FakeFTP:
    def connect(self, host, port, timeout=None):
        self.host = host
        self.port = port

    def login(self, user='', passwd=''):
        self.user = user
        return '230 ok'

    def pwd(self):
        return '/'

    def cwd(self, path):
        self.cwd_path = path

    def mlsd(self, path=None):
        yield 'pub', {'type': 'dir'}
        yield 'readme.txt', {'type': 'file', 'size': '5', 'modify': '20260101000000'}

    def retrbinary(self, cmd, callback, blocksize=8192):
        callback(b'hello')

    def quit(self):
        pass

    def close(self):
        pass


sys.modules['ftplib'] = types.SimpleNamespace(FTP=FakeFTP)

raw_srv, raw_port = start_tcp_server(raw_handler)
http_srv, http_port = start_tcp_server(http_handler)
closed_port = free_port()
httpd = ThreadingHTTPServer(('127.0.0.1', 0), ns['WorkerH'])
port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()


def get(path):
    req = Request('http://127.0.0.1:%d%s' % (port, path), headers={'Origin': 'null'})
    try:
        with urlopen(req, timeout=10) as r:
            return r.status, json.loads(r.read().decode('utf-8'))
    except HTTPError as e:
        return e.code, json.loads(e.read().decode('utf-8'))


def check(name, cond, detail=''):
    if not cond:
        print('FAIL', name, detail)
        sys.exit(1)
    print('ok   ', name)


try:
    st, j = get('/status')
    check('status v5.2 + active scan capabilities',
          st == 200 and j.get('ok') and j.get('version') == '5.2' and j.get('active_scan') is True
          and j.get('ftp') is True and isinstance(j.get('sftp'), bool), str(j)[:200])

    st, j = get('/net_ports?host=127.0.0.1&ports=%d,%d&timeout=0.3' % (raw_port, closed_port))
    check('port scan finds open port and skips closed',
          st == 200 and j.get('ok') and j.get('open') == [raw_port] and j.get('scanned') == 2
          and j.get('address') == '127.0.0.1', str(j)[:250])

    st, j = get('/net_ports?host=127.0.0.1&ports=bad')
    check('port scan rejects invalid ports', st == 400 and j.get('ok') is False)
    st, j = get('/net_ports?host=bad%20host&ports=80')
    check('port scan rejects invalid host', st == 400 and j.get('ok') is False)

    st, j = get('/net_banner?host=127.0.0.1&port=%d&probe=raw&timeout=1.5' % raw_port)
    check('raw banner grab + service guess',
          st == 200 and j.get('ok') and 'Hugin test FTP ready' in j.get('banner', '')
          and j.get('service') == 'ftp', str(j)[:250])

    st, j = get('/net_banner?host=127.0.0.1&port=%d&probe=http&timeout=1.5' % http_port)
    check('HTTP HEAD banner probe',
          st == 200 and j.get('ok') and 'HTTP/1.1 200' in j.get('banner', '')
          and j.get('service') == 'http', str(j)[:250])

    st, j = get('/net_banner?host=127.0.0.1&port=%d&probe=raw&timeout=0.3' % closed_port)
    check('banner grab reports refused connection cleanly',
          st == 200 and j.get('ok') is False
          and ('refused' in j.get('error', '').lower() or 'timed out' in j.get('error', '').lower()),
          str(j)[:200])

    st, j = get('/net_ftp?host=127.0.0.1&port=21&action=list&path=/&timeout=5')
    names = [(e.get('name'), e.get('type')) for e in j.get('entries', [])]
    check('FTP list returns entries',
          st == 200 and j.get('ok') and ('pub', 'dir') in names and ('readme.txt', 'file') in names
          and j.get('path') == '/', str(j)[:250])

    st, j = get('/net_ftp?host=127.0.0.1&port=21&action=get&path=/readme.txt&timeout=5')
    check('FTP download returns base64 data',
          st == 200 and j.get('ok') and base64.b64decode(j.get('data', '')) == b'hello'
          and j.get('name') == 'readme.txt', str(j)[:250])

    st, j = get('/net_ftp?host=bad%20host&port=21&action=list')
    check('FTP rejects invalid host', st == 400 and j.get('ok') is False)
    st, j = get('/net_sftp?host=127.0.0.1&port=1&action=list&timeout=2')
    check('SFTP endpoint responds cleanly', st == 200 and 'ok' in j and (j.get('ok') is False), str(j)[:200])
finally:
    stop.set()
    try:
        httpd.shutdown()
        httpd.server_close()
    except Exception:
        pass
    for s in (raw_srv, http_srv):
        try:
            s.close()
        except Exception:
            pass
print('all server tests passed')
