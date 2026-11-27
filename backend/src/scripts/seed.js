import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { models, User, Category, Location, StaffLocationAssignment, Item, Movement, ItemTimeline } from '../models/index.js';

const managerPassword = process.env.SEED_MANAGER_PASSWORD;
const staffPassword = process.env.SEED_STAFF_PASSWORD;
if (!managerPassword || !staffPassword || managerPassword.length < 12 || staffPassword.length < 12) {
  throw new Error('Set manager and staff seed passwords of at least 12 characters before running the seed command.');
}

try {
  await mongoose.connect(env.mongoUri);
  await Promise.all(models.map((model) => model.createIndexes()));

  const [managerHash, staffHash] = await Promise.all([
    bcrypt.hash(managerPassword, 12), bcrypt.hash(staffPassword, 12),
  ]);
  const manager = await User.findOneAndUpdate(
    { email: 'manager@stockroom.demo' },
    { $set: { name: 'Demo Manager', email: 'manager@stockroom.demo', role: 'manager', passwordHash: managerHash, isActive: true } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  );
  const staffUsers = [];
  for (const [email, name] of [['staff.one@stockroom.demo', 'Asha Patel'], ['staff.two@stockroom.demo', 'Ravi Shah']]) {
    staffUsers.push(await User.findOneAndUpdate(
      { email },
      { $set: { name, email, role: 'staff', passwordHash: staffHash, isActive: true } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    ));
  }

  const categoryNames = ['Electrical', 'Hardware', 'Safety', 'Plumbing', 'Packaging'];
  const categories = [];
  for (const name of categoryNames) {
    categories.push(await Category.findOneAndUpdate(
      { name }, { $setOnInsert: { name, description: `${name} supplies`, createdBy: manager._id } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    ));
  }

  const locationRows = [
    ['Central Warehouse', 'CENTRAL', 'Main distribution warehouse'],
    ['North Retail', 'NORTH', 'Northern retail location'],
    ['South Project Site', 'SOUTH', 'Southern project stockroom'],
  ];
  const locations = [];
  for (const [name, code, description] of locationRows) {
    locations.push(await Location.findOneAndUpdate(
      { code }, { $setOnInsert: { name, code, description, createdBy: manager._id, isActive: true } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    ));
  }
  for (const [staff, location] of [[staffUsers[0], locations[0]], [staffUsers[0], locations[1]], [staffUsers[1], locations[2]]]) {
    await StaffLocationAssignment.updateOne(
      { staff: staff._id, location: location._id },
      { $setOnInsert: { staff: staff._id, location: location._id, assignedBy: manager._id } },
      { upsert: true },
    );
  }

  const items = [];
  for (let index = 1; index <= 15; index += 1) {
    const sku = `STK-${String(index).padStart(3, '0')}`;
    let item = await Item.findOne({ sku });
    if (!item) {
      item = await Item.create({
        sku, name: ['Cable ties', 'Safety gloves', 'Steel bolts', 'Pipe sealant', 'Shipping carton'][((index - 1) % 5)],
        description: `Demo inventory item ${index}`, unit: index % 2 ? 'box' : 'each', category: categories[(index - 1) % categories.length]._id,
        reorderLevel: index % 4 === 0 ? 25 : 8, isArchived: false, createdBy: manager._id,
      });
      await ItemTimeline.create({ item: item._id, eventType: 'item_created', performedBy: manager._id });
    }
    items.push(item);
  }

  if (await Movement.countDocuments() === 0) {
    const rows = [];
    for (const [index, item] of items.entries()) {
      rows.push({ item: item._id, type: 'receipt', quantity: 30 + index * 2, location: locations[0]._id, recordedBy: manager._id, reference: 'SEED-RECEIPT' });
      if (index % 3 === 0) rows.push({ item: item._id, type: 'issue', quantity: 4, location: locations[0]._id, recordedBy: staffUsers[0]._id, reference: 'SEED-ISSUE' });
      if (index === 14) rows.push({ item: item._id, type: 'issue', quantity: 56, location: locations[0]._id, recordedBy: staffUsers[1]._id, reference: 'SEED-LOW-STOCK' });
    }
    rows.push({ item: items[0]._id, type: 'transfer', quantity: 6, sourceLocation: locations[0]._id, destinationLocation: locations[1]._id, recordedBy: manager._id, reference: 'SEED-TRANSFER' });
    rows.push({ item: items[1]._id, type: 'adjustment', quantity: 2, location: locations[0]._id, adjustmentDirection: 'increase', reason: 'Seeded opening count correction', recordedBy: manager._id });
    await Movement.insertMany(rows);
  }
  if (items[0] && !(await ItemTimeline.exists({ item: items[0]._id, eventType: 'note' }))) {
    await ItemTimeline.create({ item: items[0]._id, eventType: 'note', note: 'Sample receiving check completed.', performedBy: staffUsers[0]._id });
  }

  console.log('Seed complete: manager@stockroom.demo, staff.one@stockroom.demo, staff.two@stockroom.demo');
  console.log('Use the passwords supplied in SEED_MANAGER_PASSWORD and SEED_STAFF_PASSWORD.');
} finally {
  await mongoose.disconnect();
}
