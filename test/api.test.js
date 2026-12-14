const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { app, db, init } = require('../server');
let server, base;
before(async () => {
  await init();
  await new Promise(resolve => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  base = 'http://127.0.0.1:' + server.address().port;
});
after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  await db.close();
});
async function get(path, status = 200) {
  const res = await fetch(base + path);
  assert.equal(res.status, status);
  return res.json();
}
test('all students', async () => {
  const body = await get('/users');
  assert.equal(body.total, 3);
  assert.deepEqual(body.data.map(x => x.id), [1, 2, 3]);
});
test('student by id', async () => {
  assert.equal((await get('/users/1')).firstName, 'Захар');
});
test('search by name', async () => {
  const body = await get('/users?search=' + encodeURIComponent('захар'));
  assert.equal(body.total, 1);
  assert.equal(body.data[0].id, 1);
});
test('statistics', async () => {
  assert.deepEqual(await get('/stats'),
    { group: '1233', totalStudents: 3, withMiddleName: 2 });
});
test('invalid and missing id', async () => {
  await get('/users/0', 400);
  await get('/users/999', 404);
});
test('search literal and case-insensitive', async () => {
  assert.equal((await get('/users?search=%25')).total, 0);
  assert.equal((await get('/users?search=' + encodeURIComponent('СОЛОВЬЕВ ЗАХАР'))).total, 1);
});
