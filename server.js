'use strict';
const express = require('express');
const { Sequelize, DataTypes, Op } = require('sequelize');

const db = new Sequelize(
  process.env.DB_NAME || 'lab6',
  process.env.DB_USER || 'postgres',
  process.env.DB_PASSWORD || 'postgres',
  {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 5432),
    dialect: 'postgres', logging: false
  }
);

const Group = db.define('Group', {
  code: { type: DataTypes.STRING(10), primaryKey: true }
}, { tableName: 'groups', timestamps: false });

const Student = db.define('Student', {
  id: { type: DataTypes.INTEGER, primaryKey: true },
  lastName: { type: DataTypes.STRING(100), allowNull: false },
  firstName: { type: DataTypes.STRING(100), allowNull: false },
  middleName: { type: DataTypes.STRING(100), allowNull: true },
  group: { type: DataTypes.STRING(10), allowNull: false,
    references: { model: Group, key: 'code' } }
}, { tableName: 'students', timestamps: false });

Group.hasMany(Student, { foreignKey: 'group', sourceKey: 'code' });
Student.belongsTo(Group, { foreignKey: 'group', targetKey: 'code' });

async function init() {
  await db.authenticate();
  await db.sync();
  await db.transaction(async transaction => {
    await Group.findOrCreate({ where: { code: '1233' }, transaction });
    const data = [
      { id: 1, lastName: 'Соловьев', firstName: 'Захар',
        middleName: 'Витальевич', group: '1233' },
      { id: 2, lastName: 'Абубакиров', firstName: 'Артём',
        middleName: 'Айратович', group: '1233' },
      { id: 3, lastName: 'Иванов', firstName: 'Александр',
        middleName: null, group: '1233' }
    ];
    for (const student of data) {
      await Student.findOrCreate({
        where: { id: student.id }, defaults: student, transaction
      });
    }
  });
}

const app = express();
const route = fn => (req, res, next) =>
  Promise.resolve(fn(req, res)).catch(next);

app.get('/', (req, res) => res.json({
  service: 'Справочник студентов группы 1233',
  endpoints: ['/users', '/users/1', '/users?search=Захар', '/stats']
}));

app.get('/users', route(async (req, res) => {
  const search = String(req.query.search || '').trim();
  const where = { group: '1233' };
  if (search) {
    // Поиск подстроки ФИО в PostgreSQL, без SQL-инъекций.
    where[Op.and] = db.where(
      db.fn('strpos', db.fn('lower', db.fn('concat_ws', ' ',
        db.col('lastName'), db.col('firstName'), db.col('middleName'))),
      db.fn('lower', search)), { [Op.gt]: 0 });
  }
  const data = await Student.findAll({ where, order: [['id', 'ASC']] });
  res.json({ total: data.length, data });
}));

app.get('/users/:id', route(async (req, res) => {
  const id = Number(req.params.id);
  if (!/^[1-9]\d*$/.test(req.params.id) ||
      !Number.isSafeInteger(id) || id > 2147483647) {
    return res.status(400).json({ error: 'ID должен быть натуральным числом' });
  }
  const student = await Student.findByPk(id);
  if (!student) return res.status(404).json({ error: 'Студент не найден' });
  res.json(student);
}));

app.get('/stats', route(async (req, res) => {
  const group = '1233';
  const totalStudents = await Student.count({ where: { group } });
  const withMiddleName = await Student.count({
    where: { group, middleName: { [Op.ne]: null } }
  });
  res.json({ group, totalStudents, withMiddleName });
}));

app.use((req, res) => res.status(404).json({ error: 'Маршрут не найден' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Ошибка сервера или базы данных' });
});

if (require.main === module) {
  init().then(() => app.listen(3000, '127.0.0.1', () =>
    console.log('Сервер: http://localhost:3000/users')
  )).catch(async err => {
    console.error(err);
    await db.close();
    process.exitCode = 1;
  });
}
module.exports = { app, db, init };
