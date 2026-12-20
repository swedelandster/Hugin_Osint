#!/usr/bin/env python3
"""v9.681: tests for the embedded helper server's active network endpoints.
Usage: python3 tests/v9681_server.py /path/to/extracted_server.py
No external network access: test TCP servers run on 127.0.0.1 and ftplib is faked."""
import base64, json, socket, subprocess, sys, threading, time, types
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


def get(path, token=None):
    headers = {'Origin': 'null'}
    if token:
        headers['X-Hugin-Token'] = token
    req = Request('http://127.0.0.1:%d%s' % (port, path), headers=headers)
    try:
        with urlopen(req, timeout=10) as r:
            return r.status, json.loads(r.read().decode('utf-8'))
    except HTTPError as e:
        return e.code, json.loads(e.read().decode('utf-8'))


def control_req(url, timeout=3, data=None, method=None, token=None):
    headers = {'Content-Type': 'application/json', 'Origin': 'null'}
    if token:
        headers['X-Hugin-Token'] = token
    req = Request(url, data=(json.dumps(data).encode('utf-8') if data is not None else None),
                  headers=headers, method=method)
    with urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode('utf-8'))


def ctrl(url, timeout=3, **kw):
    return control_req(url, timeout, token=TOKEN, **kw)


def check(name, cond, detail=''):
    if not cond:
        print('FAIL', name, detail)
        sys.exit(1)
    print('ok   ', name)


TOKEN = 'test-token'


try:
    st, j = get('/status')
    check('status v5.4 + active scan + collab capabilities',
          st == 200 and j.get('ok') and j.get('version') == '5.4' and j.get('active_scan') is True and j.get('collab') is True
          and j.get('ftp') is True and isinstance(j.get('sftp'), bool), str(j)[:200])

    ns['AUTH_TOKEN'] = 'test-token'
    st, j = get('/status')
    check('token required without header', st == 401, str(j)[:200])
    st, j = get('/status', 'test-token')
    check('token accepted', st == 200 and j.get('ok') is True, str(j)[:200])
    ns['AUTH_TOKEN'] = None
    st, j = get('/net_ftp?host=127.0.0.1&port=21&action=list&path=/&user=a&pass=b')
    check('FTP rejects credentials in URL', st == 400 and j.get('ok') is False, str(j)[:200])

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

    # v5.4 built-in collaboration workspace + presence server
    st, cw = get('/collab/workspace')
    check('collab workspace starts empty', st == 200 and cw.get('ok') is True and cw.get('cases') == [] and cw.get('team') == [])
    post_payload = {'workspaceId': 'ws-test', 'cases': [{'id': 'case_c1', 'title': 'Server Collab Case', 'updatedAt': '2026-12-15T10:00:00Z', 'summary': 'v1'}],
                    'team': [{'id': 'u_a', 'name': 'Alice', 'role': 'editor', 'updatedAt': '2026-12-15T10:00:00Z'}],
                    'tombstones': {}, 'reports': [{'id': 'rep_1', 'targetName': 'Bob', 'reason': 'test', 'at': '2026-12-15T10:00:00Z'}],
                    'plugins': [{'id': 'p_srv', 'type': 'engine', 'name': 'Srv Engine', 'url': 'https://s.example/?q={query}'}],
                    'resources': [{'id': 'preset:Srv Set', 'type': 'usertab-preset', 'name': 'Srv Set', 'updatedAt': '2026-12-15T10:00:00Z', 'pins': [{'ref': 'dork'}]}]}
    cj = ctrl('http://127.0.0.1:%d/collab/workspace' % port, data=post_payload, method='POST')
    check('collab workspace POST merges and returns revision', cj.get('ok') is True and cj.get('cases') == 1 and cj.get('team') == 1 and cj.get('reports') == 1 and cj.get('plugins') == 1 and cj.get('resources') == 1, str(cj)[:220])
    st, cw2 = get('/collab/workspace')
    check('collab workspace GET returns stored data', st == 200 and cw2.get('workspaceId') == 'ws-test' and len(cw2.get('cases', [])) == 1 and len(cw2.get('team', [])) == 1 and len(cw2.get('plugins', [])) == 1 and len(cw2.get('resources', [])) == 1 and cw2['resources'][0].get('name') == 'Srv Set')
    pj = ctrl('http://127.0.0.1:%d/collab/presence' % port, data={'tab': 't_server_test', 'entry': {'memberId': 'u_a', 'at': 1, 'caseId': 'case_c1', 'caseTitle': 'Server Collab Case', 'view': 'Case Management', 'editingCaseId': 'case_c1'}}, method='POST')
    check('collab presence POST stores entry', pj.get('ok') is True and 't_server_test' in pj.get('entries', {}), str(pj)[:200])
    st, pg = get('/collab/presence')
    check('collab presence GET returns entry', st == 200 and pg.get('entries', {}).get('t_server_test', {}).get('memberId') == 'u_a')
    enc = {'huginEncrypted': True, 'alg': 'AES-GCM', 'kdf': 'PBKDF2-SHA256', 'iter': 1000, 'salt': 'c2FsdA==', 'iv': 'aXY=', 'data': 'ZGF0YQ=='}
    ej = ctrl('http://127.0.0.1:%d/collab/workspace' % port, data=enc, method='POST')
    check('collab workspace stores encrypted envelope', ej.get('ok') is True and ej.get('encrypted') is True)
    st, eg = get('/collab/workspace')
    check('collab workspace GET returns encrypted envelope', st == 200 and eg.get('huginEncrypted') is True and eg.get('data') == 'ZGF0YQ==')

    # v5.3 automation CLI + start/stop control server on custom ports
    import io
    def wait_worker(port, want, timeout=6):
        end = time.time() + timeout
        while time.time() < end:
            try:
                jj = ctrl('http://127.0.0.1:%d/status' % port, 0.5)
                if bool(jj.get('ok')) == want:
                    return jj
            except Exception:
                pass
            if not want:
                return {'ok': False}
            time.sleep(0.1)
        return None

    def free_port():
        so = socket.socket(); so.bind(('127.0.0.1', 0)); pp = so.getsockname()[1]; so.close(); return pp

    ver = subprocess.run([sys.executable, SRC, '--version'], capture_output=True, text=True, timeout=8)
    check('CLI --version reports v5.4', ver.returncode == 0 and 'v5.4' in ver.stdout, ver.stdout + ver.stderr)
    wp, cp = free_port(), free_port()
    while cp == wp:
        cp = free_port()
    proc = subprocess.Popen([sys.executable, SRC, '--quiet', '--port', str(wp), '--control-port', str(cp), '--token', TOKEN],
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    try:
        jj = wait_worker(wp, True)
        check('CLI --port/--control-port starts manager + worker', bool(jj and jj.get('ok') and jj.get('version') == '5.4'), str(jj)[:180])
        stj = subprocess.run([sys.executable, SRC, '--status', '--port', str(wp), '--control-port', str(cp), '--token', TOKEN],
                             capture_output=True, text=True, timeout=8)
        data = json.loads(stj.stdout or '{}')
        check('CLI --status prints JSON status with exit 0', stj.returncode == 0 and data.get('worker', {}).get('ok') is True and data.get('ports', {}).get('worker') == wp, stj.stdout[:220])
        stopped = ctrl('http://127.0.0.1:%d/stop' % cp)
        check('control /stop stops the worker', stopped.get('ok') is True and stopped.get('worker') is False and stopped.get('stopped') is True, str(stopped)[:200])
        time.sleep(2.3)
        try:
            ctrl('http://127.0.0.1:%d/status' % wp, 0.4)
            still_up = True
        except Exception:
            still_up = False
        check('watchdog does not restart after manual /stop', still_up is False)
        stj2 = subprocess.run([sys.executable, SRC, '--status', '--port', str(wp), '--control-port', str(cp)],
                              capture_output=True, text=True, timeout=8)
        check('CLI --status exits 1 when worker is stopped', stj2.returncode == 1, 'rc=' + str(stj2.returncode))
        started = ctrl('http://127.0.0.1:%d/start' % cp)
        check('control /start brings the worker back', started.get('ok') is True and started.get('worker') is True, str(started)[:200])
        check('worker answers after /start', bool(wait_worker(wp, True)))
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()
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
