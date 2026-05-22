require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');

const connectDB = require('../config/db');

const seedData = async () => {
  await connectDB();

  console.log('🌱 Seeding database...');

  // Clean existing data
  await Promise.all([User.deleteMany(), Project.deleteMany(), Task.deleteMany()]);

  // Create users
  const admin = await User.create({
    name: 'Alice Admin',
    email: 'admin@taskmanager.com',
    password: 'Admin123',
    role: 'admin',
  });

  const member1 = await User.create({
    name: 'Bob Developer',
    email: 'bob@taskmanager.com',
    password: 'Member123',
    role: 'member',
  });

  const member2 = await User.create({
    name: 'Carol Designer',
    email: 'carol@taskmanager.com',
    password: 'Member123',
    role: 'member',
  });

  const member3 = await User.create({
    name: 'Dave QA',
    email: 'dave@taskmanager.com',
    password: 'Member123',
    role: 'member',
  });

  console.log('✅ Users created');

  // Create projects
  const project1 = await Project.create({
    title: 'E-Commerce Platform Rewrite',
    description: 'Full modernization of the legacy e-commerce system using React and Node.js',
    status: 'active',
    priority: 'high',
    createdBy: admin._id,
    members: [
      { user: admin._id, role: 'admin' },
      { user: member1._id, role: 'member' },
      { user: member2._id, role: 'member' },
      { user: member3._id, role: 'member' },
    ],
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    tags: ['react', 'node', 'mongodb'],
  });

  const project2 = await Project.create({
    title: 'Mobile App MVP',
    description: 'React Native mobile application for iOS and Android',
    status: 'active',
    priority: 'medium',
    createdBy: admin._id,
    members: [
      { user: admin._id, role: 'admin' },
      { user: member1._id, role: 'member' },
      { user: member2._id, role: 'admin' },
    ],
    dueDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    tags: ['react-native', 'mobile'],
  });

  const project3 = await Project.create({
    title: 'Internal Dashboard',
    description: 'Analytics dashboard for internal business metrics',
    status: 'on-hold',
    priority: 'low',
    createdBy: member1._id,
    members: [
      { user: member1._id, role: 'admin' },
      { user: member3._id, role: 'member' },
    ],
    tags: ['analytics', 'charts'],
  });

  console.log('✅ Projects created');

  // Create tasks for project1
  const tasks = [
    { title: 'Set up project repository and CI/CD pipeline', status: 'completed', priority: 'high', assignedTo: member1._id, project: project1._id, createdBy: admin._id, completedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) },
    { title: 'Design system and component library', status: 'completed', priority: 'high', assignedTo: member2._id, project: project1._id, createdBy: admin._id, completedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) },
    { title: 'Authentication module (JWT + refresh tokens)', status: 'in-progress', priority: 'critical', assignedTo: member1._id, project: project1._id, createdBy: admin._id, dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000) },
    { title: 'Product catalog API integration', status: 'in-progress', priority: 'high', assignedTo: member1._id, project: project1._id, createdBy: admin._id, dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000) },
    { title: 'Shopping cart and checkout flow', status: 'pending', priority: 'high', assignedTo: member2._id, project: project1._id, createdBy: admin._id, dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000) },
    { title: 'Payment gateway integration', status: 'pending', priority: 'critical', assignedTo: member1._id, project: project1._id, createdBy: admin._id, dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) },
    { title: 'Write unit tests for core modules', status: 'pending', priority: 'medium', assignedTo: member3._id, project: project1._id, createdBy: admin._id, dueDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000) },
    { title: 'Performance optimization audit', status: 'pending', priority: 'low', assignedTo: member3._id, project: project1._id, createdBy: admin._id, dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) }, // overdue

    // Project 2 tasks
    { title: 'App wireframes and prototypes', status: 'completed', priority: 'high', assignedTo: member2._id, project: project2._id, createdBy: admin._id, completedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    { title: 'Setup React Native environment', status: 'completed', priority: 'medium', assignedTo: member1._id, project: project2._id, createdBy: admin._id, completedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000) },
    { title: 'Push notification integration', status: 'in-progress', priority: 'medium', assignedTo: member1._id, project: project2._id, createdBy: admin._id, dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
    { title: 'App Store submission preparation', status: 'pending', priority: 'high', assignedTo: member2._id, project: project2._id, createdBy: member1._id, dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },

    // Project 3 tasks
    { title: 'Gather KPI requirements', status: 'completed', priority: 'medium', assignedTo: member3._id, project: project3._id, createdBy: member1._id, completedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000) },
    { title: 'Design chart mockups', status: 'pending', priority: 'low', assignedTo: member3._id, project: project3._id, createdBy: member1._id, dueDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) }, // overdue
  ];

  await Task.insertMany(tasks.map((t) => ({
    ...t,
    activityLog: [{ action: 'Task created', performedBy: t.createdBy }],
  })));

  console.log('✅ Tasks created');
  console.log('\n🎉 Seed complete!\n');
  console.log('Test Accounts:');
  console.log('──────────────────────────────────');
  console.log('Admin:   admin@taskmanager.com / Admin123');
  console.log('Member:  bob@taskmanager.com   / Member123');
  console.log('Member:  carol@taskmanager.com / Member123');
  console.log('Member:  dave@taskmanager.com  / Member123');
  console.log('──────────────────────────────────\n');

  process.exit(0);
};

seedData().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
