// A local SMTP server for the tests, over plain TCP: it answers each command from a script and keeps what it heard.
// An answer of null closes the connection and an empty one stays silent, to test the failures.
import { createServer } from 'node:net';

const DEFAULT_ANSWERS = Object.freeze({
  GREETING: '220 fake ready',
  EHLO: '250-fake greets you\r\n250-AUTH PLAIN LOGIN\r\n250 SIZE 35882577',
  AUTH: '235 2.7.0 Accepted',
  MAIL: '250 2.1.0 OK',
  RCPT: '250 2.1.5 OK',
  DATA: '354 Go ahead',
  END: '250 2.0.0 OK queued as 42',
  QUIT: '221 2.0.0 closing',
});

function answer(socket, text) {
  if (text === null) {
    socket.destroy();
  } else if (text !== '') {
    socket.write(`${text}\r\n`);
  }
}

function talk(socket, answers, heard) {
  let buffer = '';
  let inData = false;
  socket.setEncoding('utf8');
  socket.on('error', () => {});
  socket.on('data', (chunk) => {
    buffer += chunk;
    for (let end = buffer.indexOf(inData ? '\r\n.\r\n' : '\r\n'); end >= 0; end = buffer.indexOf(inData ? '\r\n.\r\n' : '\r\n')) {
      const piece = buffer.slice(0, end);
      buffer = buffer.slice(end + (inData ? 5 : 2));
      heard.push(piece);
      const verb = inData ? 'END' : piece.split(' ')[0].toUpperCase();
      inData = verb === 'DATA';
      answer(socket, answers[verb]);
    }
  });
  answer(socket, answers.GREETING);
}

/** { port, heard, connect(options), close() }; `answers` replaces the default answer of each verb it names. */
export async function startFakeSmtp(answers = {}) {
  const heard = [];
  const connections = [];
  const server = createServer((socket) => connections.push(socket) && talk(socket, { ...DEFAULT_ANSWERS, ...answers }, heard));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const { connect } = await import('node:net');
  return {
    port,
    heard,
    connect: (options) => heard.push(options) && connect(port, '127.0.0.1'),
    close: () => new Promise((resolve) => server.close(resolve) && connections.forEach((socket) => socket.destroy())),
  };
}
