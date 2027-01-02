# A plain FTP server for deploy.test.mjs: python3 ftp.py <folder> <port>
# Needs pyftpdlib (apt-get install python3-pyftpdlib).
import sys
from pyftpdlib.authorizers import DummyAuthorizer
from pyftpdlib.handlers import FTPHandler
from pyftpdlib.servers import FTPServer
import logging
logging.disable(logging.CRITICAL)
users = DummyAuthorizer()
users.add_user('test', 'test', sys.argv[1], perm='elradfmwMT')
FTPHandler.authorizer = users
FTPServer(('127.0.0.1', int(sys.argv[2])), FTPHandler).serve_forever()
