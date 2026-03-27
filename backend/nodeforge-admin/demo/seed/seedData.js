/**
 * Seed Data Script
 * Creates 1000+ records for testing
 */

const { sequelize, User, Category, Product, Order, Supplier } = require('../models');

// Helper to generate random data
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomPrice() {
  return (Math.random() * 1000 + 10).toFixed(2);
}

function randomStatus() {
  const statuses = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
  return statuses[randomInt(0, statuses.length - 1)];
}

async function seedData() {
  console.log('Starting database seed...');
  
  try {
    // Sync database (drop and recreate tables)
    await sequelize.sync({ force: true });
    console.log('✓ Database synced');

    // Create Users (100 users)
    console.log('Creating users...');
    const users = [];
    const roles = ['ADMIN', 'EDITOR', 'VIEWER'];
    
    for (let i = 1; i <= 100; i++) {
      users.push({
        name: `User ${i}`,
        email: `user${i}@example.com`,
        role: roles[randomInt(0, roles.length - 1)],
        active: Math.random() > 0.1 // 90% active
      });
    }
    
    const createdUsers = await User.bulkCreate(users);
    console.log(`✓ Created ${createdUsers.length} users`);

    // Create Categories (20 categories)
    console.log('Creating categories...');
    const categories = [];
    const categoryNames = [
      'Electronics', 'Clothing', 'Books', 'Home & Garden', 'Sports',
      'Toys', 'Food & Beverage', 'Health & Beauty', 'Automotive', 'Music',
      'Movies', 'Games', 'Office Supplies', 'Pet Supplies', 'Jewelry',
      'Tools', 'Baby Products', 'Outdoor', 'Crafts', 'Industrial'
    ];
    
    for (const name of categoryNames) {
      categories.push({
        name,
        slug: name.toLowerCase().replace(/\s+/g, '-').replace(/&/g, 'and'),
        description: `${name} category with various products`
      });
    }
    
    const createdCategories = await Category.bulkCreate(categories);
    console.log(`✓ Created ${createdCategories.length} categories`);

    // Create Products (500 products)
    console.log('Creating products...');
    const products = [];
    
    for (let i = 1; i <= 500; i++) {
      const category = createdCategories[randomInt(0, createdCategories.length - 1)];
      products.push({
        name: `Product ${i}`,
        sku: `PRD-${String(i).padStart(6, '0')}`,
        description: `Description for product ${i}. This is a great product in the ${category.name} category.`,
        price: randomPrice(),
        stock: randomInt(0, 1000),
        published: Math.random() > 0.2, // 80% published
        categoryId: category.id
      });
    }
    
    const createdProducts = await Product.bulkCreate(products);
    console.log(`✓ Created ${createdProducts.length} products`);

    // Create Orders (1000 orders)
    console.log('Creating orders...');
    const orders = [];
    
    for (let i = 1; i <= 1000; i++) {
      const user = createdUsers[randomInt(0, createdUsers.length - 1)];
      const product = createdProducts[randomInt(0, createdProducts.length - 1)];
      const quantity = randomInt(1, 10);
      const totalAmount = (parseFloat(product.price) * quantity).toFixed(2);
      
      orders.push({
        orderNumber: `ORD-${String(i).padStart(8, '0')}`,
        status: randomStatus(),
        quantity,
        totalAmount,
        shippingAddress: `${randomInt(100, 9999)} Main St, City ${randomInt(1, 100)}, State ${randomInt(10, 99)}`,
        notes: Math.random() > 0.5 ? `Order notes for order ${i}` : null,
        userId: user.id,
        productId: product.id
      });
    }
    
    const createdOrders = await Order.bulkCreate(orders);
    console.log(`✓ Created ${createdOrders.length} orders`);

    // Create Suppliers (10 suppliers)
    console.log('Creating suppliers...');
    const suppliers = [
      { name: 'ABC Supplies Inc', email: 'contact@abcsupplies.com', phone: '+1-555-0101', address: '123 Supply St, New York, NY', active: true },
      { name: 'Global Parts Ltd', email: 'info@globalparts.com', phone: '+1-555-0102', address: '456 Parts Ave, Los Angeles, CA', active: true },
      { name: 'Tech Components Co', email: 'sales@techcomponents.com', phone: '+1-555-0103', address: '789 Tech Blvd, San Francisco, CA', active: true },
      { name: 'Quality Materials', email: 'orders@qualitymaterials.com', phone: '+1-555-0104', address: '321 Material Rd, Chicago, IL', active: true },
      { name: 'Fast Shipping Supplies', email: 'support@fastshipping.com', phone: '+1-555-0105', address: '654 Ship Lane, Houston, TX', active: false },
      { name: 'Premium Goods Inc', email: 'info@premiumgoods.com', phone: '+1-555-0106', address: '987 Premium Dr, Miami, FL', active: true },
      { name: 'Bulk Distributors', email: 'sales@bulkdist.com', phone: '+1-555-0107', address: '147 Bulk Rd, Seattle, WA', active: true },
      { name: 'Express Logistics', email: 'contact@expresslog.com', phone: '+1-555-0108', address: '258 Express Way, Boston, MA', active: true },
      { name: 'Wholesale Partners', email: 'partners@wholesale.com', phone: '+1-555-0109', address: '369 Wholesale Blvd, Denver, CO', active: true },
      { name: 'Direct Source Ltd', email: 'info@directsource.com', phone: '+1-555-0110', address: '741 Direct St, Austin, TX', active: true }
    ];
    
    const createdSuppliers = await Supplier.bulkCreate(suppliers);
    console.log(`✓ Created ${createdSuppliers.length} suppliers`);

    // Summary
    console.log('\n=== Seed Complete ===');
    console.log(`Total records created: ${createdUsers.length + createdCategories.length + createdProducts.length + createdOrders.length + createdSuppliers.length}`);
    console.log(`  - Users: ${createdUsers.length}`);
    console.log(`  - Categories: ${createdCategories.length}`);
    console.log(`  - Products: ${createdProducts.length}`);
    console.log(`  - Orders: ${createdOrders.length}`);
    console.log(`  - Suppliers: ${createdSuppliers.length}`);
    
  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  }
}

// Run seed if called directly
if (require.main === module) {
  seedData()
    .then(() => {
      console.log('\n✓ Seed completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n✗ Seed failed:', error);
      process.exit(1);
    });
}

module.exports = { seedData };
