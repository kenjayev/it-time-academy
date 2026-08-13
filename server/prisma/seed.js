import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import { coinMetrics, seedMetrics } from './seed-config.js';

if (process.env.NODE_ENV === 'production' || process.env.DEMO_SEED !== 'true') {
  throw new Error('Demo seed faqat NODE_ENV=development va DEMO_SEED=true bilan ishlaydi.');
}

const prisma = new PrismaClient();

const permissions = [
  'dashboard.read',
  'branches.read',
  'branches.create',
  'branches.update',
  'branches.delete',
  'positions.read',
  'positions.create',
  'positions.update',
  'positions.delete',
  'employees.read',
  'employees.create',
  'employees.update',
  'employees.delete',
  'kpi.read',
  'kpi.manage',
  'kpi.input',
  'payroll.read',
  'payroll.calculate',
  'payroll.adjust',
  'payroll.approve',
  'payroll.close',
  'payroll.reopen',
  'users.read',
  'users.manage',
  'audit.read',
];

const rolePermissions = {
  SUPER_ADMIN: permissions,
  BRANCH_MANAGER: permissions.filter(
    (item) =>
      ![
        'branches.create',
        'branches.delete',
        'positions.create',
        'positions.update',
        'positions.delete',
        'users.manage',
        'kpi.manage',
        'payroll.calculate',
        'payroll.approve',
        'payroll.close',
        'payroll.reopen',
      ].includes(item),
  ),
  MANAGER: [
    'dashboard.read',
    'branches.read',
    'positions.read',
    'employees.read',
    'employees.create',
    'employees.update',
    'kpi.read',
    'kpi.input',
    'payroll.read',
    'payroll.adjust',
    'audit.read',
  ],
  OPERATOR: [
    'dashboard.read',
    'branches.read',
    'positions.read',
    'employees.read',
    'kpi.read',
    'payroll.read',
  ],
  TEACHER: [
    'dashboard.read',
    'branches.read',
    'positions.read',
    'employees.read',
    'kpi.read',
    'payroll.read',
  ],
};

const positionData = [
  ['BRANCH_HEAD', 'Filial rahbari'],
  ['ADMIN', 'Admin'],
  ['MANAGER', 'Manager'],
  ['OPERATOR', 'Operator'],
  ['TEACHER', 'Ustoz'],
];

const people = [
  ['Azizbek', 'Karimov', 'BRANCH_HEAD', 8000000],
  ['Dilnoza', 'Rahimova', 'ADMIN', 5500000],
  ['Javohir', 'Usmonov', 'OPERATOR', 4200000],
  ['Madina', 'Aliyeva', 'TEACHER', 6000000],
  ['Sardor', 'Ergashev', 'TEACHER', 5800000],
  ['Nodira', 'Qodirova', 'BRANCH_HEAD', 7800000],
  ['Bekzod', 'Tursunov', 'ADMIN', 5200000],
  ['Aziza', 'Nazarova', 'MANAGER', 5000000],
  ['Shahzod', 'Sobirov', 'TEACHER', 5700000],
  ['Malika', 'Rasulova', 'TEACHER', 5900000],
  ['Kamola', 'Saidova', 'BRANCH_HEAD', 7600000],
  ['Akmal', 'Yusupov', 'ADMIN', 5100000],
  ['Zarina', 'Ismoilova', 'OPERATOR', 4000000],
  ['Otabek', 'Hamidov', 'TEACHER', 5600000],
  ['Sevara', 'Abdullayeva', 'TEACHER', 6100000],
];

async function seedAccess() {
  const permissionRows = {};
  for (const code of permissions)
    permissionRows[code] = await prisma.permission.upsert({
      where: { code },
      update: {},
      create: { code, description: code },
    });
  const roles = {};
  for (const code of Object.keys(rolePermissions)) {
    roles[code] = await prisma.role.upsert({
      where: { code },
      update: { name: code.replaceAll('_', ' ') },
      create: { code, name: code.replaceAll('_', ' ') },
    });
    await prisma.rolePermission.deleteMany({ where: { roleId: roles[code].id } });
    await prisma.rolePermission.createMany({
      data: rolePermissions[code].map((permission) => ({
        roleId: roles[code].id,
        permissionId: permissionRows[permission].id,
      })),
    });
  }
  return roles;
}

async function seedOrganization() {
  const positions = {};
  for (const [code, name] of positionData)
    positions[code] = await prisma.position.upsert({
      where: { code },
      update: { name, status: 'ACTIVE', deletedAt: null },
      create: { code, name, description: `${name} uchun boshlang‘ich lavozim` },
    });
  const branchData = [
    {
      code: 'CHILONZOR',
      name: 'Chilonzor filiali',
      address: 'Toshkent, Chilonzor tumani',
      phone: '+998 71 200 10 01',
      type: 'LARGE',
      studentCount: 180,
    },
    {
      code: 'SERGELI',
      name: 'Sergeli filiali',
      address: 'Toshkent, Sergeli tumani',
      phone: '+998 71 200 10 02',
      type: 'SMALL',
      studentCount: 85,
    },
    {
      code: 'YUNUSOBOD',
      name: 'Yunusobod filiali',
      address: 'Toshkent, Yunusobod tumani',
      phone: '+998 71 200 10 03',
      type: 'LARGE',
      studentCount: 210,
    },
  ];
  const branches = [];
  for (const data of branchData)
    branches.push(
      await prisma.branch.upsert({
        where: { code: data.code },
        update: { ...data, status: 'ACTIVE', deletedAt: null },
        create: data,
      }),
    );
  return { positions, branches };
}

async function seedEmployees(positions, branches) {
  const employees = [];
  for (let index = 0; index < people.length; index += 1) {
    const [firstName, lastName, positionCode, fixedSalary] = people[index];
    const branch = branches[Math.floor(index / 5)];
    const hireDate = new Date(Date.UTC(2024 + (index % 2), index % 10, 1 + (index % 20)));
    const pinfl = `3260800${String(index + 1).padStart(7, '0')}`;
    const employee = await prisma.employee.upsert({
      where: { pinfl },
      update: {
        firstName,
        lastName,
        positionId: positions[positionCode].id,
        branchId: branch.id,
        fixedSalary,
        status: 'ACTIVE',
        deletedAt: null,
      },
      create: {
        firstName,
        lastName,
        pinfl,
        primaryPhone: `+998 90 100 ${String(index).padStart(2, '0')} ${String(index + 10).padStart(2, '0')}`,
        email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@ittime.uz`,
        positionId: positions[positionCode].id,
        branchId: branch.id,
        hireDate,
        fixedSalary,
        rating: 72 + ((index * 2) % 27),
        probationEndsAt: index % 4 === 0 ? new Date(Date.UTC(2026, 9, 1)) : null,
      },
    });
    await prisma.employeeSalaryHistory.upsert({
      where: { id: `salary_demo_${index}` },
      update: { amount: fixedSalary, effectiveFrom: hireDate },
      create: {
        id: `salary_demo_${index}`,
        employeeId: employee.id,
        amount: fixedSalary,
        effectiveFrom: hireDate,
        reason: 'Demo boshlang‘ich oylik',
      },
    });
    const dueDate = new Date(hireDate);
    dueDate.setUTCMonth(dueDate.getUTCMonth() + 3);
    await prisma.salaryReview.upsert({
      where: { id: `review_demo_${index}` },
      update: { dueDate },
      create: { id: `review_demo_${index}`, employeeId: employee.id, dueDate },
    });
    employees.push(employee);
  }
  for (let branchIndex = 0; branchIndex < branches.length; branchIndex += 1)
    await prisma.branch.update({
      where: { id: branches[branchIndex].id },
      data: { managerEmployeeId: employees[branchIndex * 5].id },
    });

  for (let branchIndex = 0; branchIndex < branches.length; branchIndex += 1) {
    for (let number = 1; number <= 4; number += 1) {
      const code = `${branches[branchIndex].code}-G${number}`;
      const group = await prisma.group.upsert({
        where: { code },
        update: {},
        create: { code, name: `${number}-guruh`, branchId: branches[branchIndex].id },
      });
      const teachers = employees.filter(
        (item) =>
          item.branchId === branches[branchIndex].id && item.positionId === positions.TEACHER.id,
      );
      if (teachers.length)
        await prisma.employeeGroup.upsert({
          where: {
            employeeId_groupId: {
              employeeId: teachers[(number - 1) % teachers.length].id,
              groupId: group.id,
            },
          },
          update: { endedAt: null },
          create: { employeeId: teachers[(number - 1) % teachers.length].id, groupId: group.id },
        });
    }
  }
  return employees;
}

async function seedKpis(positions) {
  for (const metric of seedMetrics) {
    const { positions: positionCodes, rules, ...data } = metric;
    const kpi = await prisma.kpi.upsert({
      where: { code: data.code },
      update: { ...data, isActive: true, deletedAt: null },
      create: data,
    });
    await prisma.kpiPosition.deleteMany({ where: { kpiId: kpi.id } });
    await prisma.kpiPosition.createMany({
      data: positionCodes.map((code) => ({ kpiId: kpi.id, positionId: positions[code].id })),
    });
    await prisma.kpiRule.deleteMany({ where: { kpiId: kpi.id, results: { none: {} } } });
    const existing = await prisma.kpiRule.count({ where: { kpiId: kpi.id } });
    if (!existing) {
      for (let index = 0; index < rules.length; index += 1) {
        const rule = rules[index];
        await prisma.kpiRule.create({
          data: {
            ...rule,
            kpiId: kpi.id,
            ruleKey: `${data.code}_R${index + 1}`,
            version: 1,
            conditions: rule.conditions ?? {},
            effectiveFrom: new Date(rule.effectiveFrom),
            effectiveTo: rule.effectiveTo ? new Date(rule.effectiveTo) : null,
          },
        });
      }
    }
  }
}

async function main() {
  const roles = await seedAccess();
  const { positions, branches } = await seedOrganization();
  const employees = await seedEmployees(positions, branches);
  const passwordHash = await bcrypt.hash('Admin123!', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@ittime.uz' },
    update: { passwordHash, roleId: roles.SUPER_ADMIN.id, status: 'ACTIVE' },
    create: {
      name: 'Super Administrator',
      email: 'admin@ittime.uz',
      passwordHash,
      roleId: roles.SUPER_ADMIN.id,
    },
  });
  await seedKpis(positions);
  const period = await prisma.payrollPeriod.upsert({
    where: { year_month: { year: 2026, month: 8 } },
    update: {},
    create: { year: 2026, month: 8, status: 'OPEN', openedAt: new Date() },
  });
  await prisma.advance.upsert({
    where: { id: 'advance_demo_1' },
    update: { amount: 1000000 },
    create: {
      id: 'advance_demo_1',
      employeeId: employees[1].id,
      payrollPeriodId: period.id,
      amount: 1000000,
      date: new Date(Date.UTC(2026, 7, 15)),
      notes: 'Demo avans',
    },
  });
  await prisma.branchReward.upsert({
    where: { id: 'branch_reward_demo' },
    update: {},
    create: {
      id: 'branch_reward_demo',
      branchId: branches[0].id,
      payrollPeriodId: period.id,
      name: 'Eng yaxshi foiz natijasi',
      amount: 1000000,
      notes: 'Shaxsiy payrollga qo‘shilmaydigan filial budjeti',
    },
  });
  const teacher = employees.find((item) => item.positionId === positions.TEACHER.id);
  for (let index = 0; index < coinMetrics.length; index += 1)
    await prisma.coinLedger.upsert({
      where: { id: `coin_demo_${index}` },
      update: {},
      create: {
        id: `coin_demo_${index}`,
        employeeId: teacher.id,
        direction: coinMetrics[index].amount > 0 ? 'EARN' : 'SPEND',
        amount: Math.abs(coinMetrics[index].amount),
        reason: coinMetrics[index].reason,
      },
    });
  console.info(
    `Seed tayyor: ${branches.length} filial, ${employees.length} xodim, ${seedMetrics.length} KPI, admin ${admin.email}.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
