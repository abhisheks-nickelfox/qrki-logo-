/**
 * Seed Data - College Logos Project
 * Seeds sample data for testing and demonstration
 */

const sequelize = require('../database');
const bcrypt = require('bcrypt');
const { AdminUser, User, College } = require('../models');

async function seedData() {
  try {
    console.log('🌱 Starting database seeding...');
    
    // Sync database (create tables if they don't exist)
    await sequelize.sync({ force: true }); // WARNING: This drops all tables!
    console.log('📊 Database synced');
    
    // 1. Seed Admin Users
    console.log('👤 Seeding admin users...');
    const hashedAdminPassword = await bcrypt.hash('admin123', 10);
    const hashedEditorPassword = await bcrypt.hash('editor123', 10);
    const hashedViewerPassword = await bcrypt.hash('viewer123', 10);
    
    const adminUsers = await AdminUser.bulkCreate([
      {
        username: 'admin',
        email: 'admin@example.com',
        password: hashedAdminPassword,
        role: 'SUPER_ADMIN',
        active: true
      },
      {
        username: 'editor',
        email: 'editor@example.com',
        password: hashedEditorPassword,
        role: 'EDITOR',
        active: true
      },
      {
        username: 'viewer',
        email: 'viewer@example.com',
        password: hashedViewerPassword,
        role: 'VIEWER',
        active: true
      }
    ]);
    console.log(`✅ Created ${adminUsers.length} admin users`);
    
    // 2. Seed Colleges with various logo statuses
    console.log('🏫 Seeding colleges...');
    const colleges = await College.bulkCreate([
      // Approved colleges with logos
      {
        name: 'Massachusetts Institute of Technology',
        domain: 'mit',
        fullDomain: 'mit.edu',
        logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0c/MIT_logo.svg/200px-MIT_logo.svg.png',
        logoStatus: 'verified',
        logoApproved: true,
        logoApprovedAt: new Date(),
        logoApprovedBy: 1,
        isActive: true
      },
      {
        name: 'Stanford University',
        domain: 'stanford',
        fullDomain: 'stanford.edu',
        logoUrl: 'https://identity.stanford.edu/wp-content/uploads/sites/3/2020/07/block-s-right.png',
        logoStatus: 'verified',
        logoApproved: true,
        logoApprovedAt: new Date(),
        logoApprovedBy: 1,
        isActive: true
      },
      {
        name: 'Harvard University',
        domain: 'harvard',
        fullDomain: 'harvard.edu',
        logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cc/Harvard_University_coat_of_arms.svg/200px-Harvard_University_coat_of_arms.svg.png',
        logoStatus: 'verified',
        logoApproved: true,
        logoApprovedAt: new Date(),
        logoApprovedBy: 1,
        isActive: true
      },
      {
        name: 'University of California Berkeley',
        domain: 'berkeley',
        fullDomain: 'berkeley.edu',
        logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Seal_of_University_of_California%2C_Berkeley.svg/200px-Seal_of_University_of_California%2C_Berkeley.svg.png',
        logoStatus: 'verified',
        logoApproved: true,
        logoApprovedAt: new Date(),
        logoApprovedBy: 1,
        isActive: true
      },
      {
        name: 'California Institute of Technology',
        domain: 'caltech',
        fullDomain: 'caltech.edu',
        logoUrl: 'https://upload.wikimedia.org/wikipedia/en/thumb/a/a4/Seal_of_the_California_Institute_of_Technology.svg/200px-Seal_of_the_California_Institute_of_Technology.svg.png',
        logoStatus: 'verified',
        logoApproved: true,
        logoApprovedAt: new Date(),
        logoApprovedBy: 1,
        isActive: true
      },
      
      // Pending approval (found by scraper)
      {
        name: 'Princeton University',
        domain: 'princeton',
        fullDomain: 'princeton.edu',
        logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/Princeton_seal.svg/200px-Princeton_seal.svg.png',
        logoStatus: 'found',
        logoApproved: false,
        isActive: true
      },
      {
        name: 'Yale University',
        domain: 'yale',
        fullDomain: 'yale.edu',
        logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/Yale_University_Shield_1.svg/200px-Yale_University_Shield_1.svg.png',
        logoStatus: 'found',
        logoApproved: false,
        isActive: true
      },
      {
        name: 'Columbia University',
        domain: 'columbia',
        fullDomain: 'columbia.edu',
        logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fa/Seal_of_Columbia_University.svg/200px-Seal_of_Columbia_University.svg.png',
        logoStatus: 'found',
        logoApproved: false,
        isActive: true
      },
      
      // Not found (scraper couldn't find logo)
      {
        name: 'University of Chicago',
        domain: 'uchicago',
        fullDomain: 'uchicago.edu',
        logoUrl: null,
        logoStatus: 'not_found',
        logoApproved: false,
        isActive: true
      },
      {
        name: 'Cornell University',
        domain: 'cornell',
        fullDomain: 'cornell.edu',
        logoUrl: null,
        logoStatus: 'not_found',
        logoApproved: false,
        isActive: true
      },
      
      // Pending (no logo yet)
      {
        name: 'University of Pennsylvania',
        domain: 'upenn',
        fullDomain: 'upenn.edu',
        logoUrl: null,
        logoStatus: 'pending',
        logoApproved: false,
        isActive: true
      },
      {
        name: 'Duke University',
        domain: 'duke',
        fullDomain: 'duke.edu',
        logoUrl: null,
        logoStatus: 'pending',
        logoApproved: false,
        isActive: true
      },
      {
        name: 'Northwestern University',
        domain: 'northwestern',
        fullDomain: 'northwestern.edu',
        logoUrl: null,
        logoStatus: 'pending',
        logoApproved: false,
        isActive: true
      },
      
      // Manually uploaded
      {
        name: 'Johns Hopkins University',
        domain: 'jhu',
        fullDomain: 'jhu.edu',
        logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e8/Johns_Hopkins_University_seal.svg/200px-Johns_Hopkins_University_seal.svg.png',
        logoStatus: 'manual',
        logoApproved: true,
        logoApprovedAt: new Date(),
        logoApprovedBy: 1,
        logoUploadedBy: 1,
        isActive: true
      },
      {
        name: 'Carnegie Mellon University',
        domain: 'cmu',
        fullDomain: 'cmu.edu',
        logoUrl: 'https://upload.wikimedia.org/wikipedia/en/thumb/b/bb/Carnegie_Mellon_University_seal.svg/200px-Carnegie_Mellon_University_seal.svg.png',
        logoStatus: 'manual',
        logoApproved: true,
        logoApprovedAt: new Date(),
        logoApprovedBy: 1,
        logoUploadedBy: 1,
        isActive: true
      },
      
      // Additional colleges for testing
      {
        name: 'University of Michigan',
        domain: 'umich',
        fullDomain: 'umich.edu',
        logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/93/Seal_of_the_University_of_Michigan.svg/200px-Seal_of_the_University_of_Michigan.svg.png',
        logoStatus: 'verified',
        logoApproved: true,
        logoApprovedAt: new Date(),
        logoApprovedBy: 1,
        isActive: true
      },
      {
        name: 'University of Texas at Austin',
        domain: 'utexas',
        fullDomain: 'utexas.edu',
        logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/The_University_of_Texas_at_Austin_seal.svg/200px-The_University_of_Texas_at_Austin_seal.svg.png',
        logoStatus: 'verified',
        logoApproved: true,
        logoApprovedAt: new Date(),
        logoApprovedBy: 1,
        isActive: true
      },
      {
        name: 'Georgia Institute of Technology',
        domain: 'gatech',
        fullDomain: 'gatech.edu',
        logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6c/Georgia_Tech_seal.svg/200px-Georgia_Tech_seal.svg.png',
        logoStatus: 'verified',
        logoApproved: true,
        logoApprovedAt: new Date(),
        logoApprovedBy: 1,
        isActive: true
      },
      {
        name: 'University of Washington',
        domain: 'uw',
        fullDomain: 'uw.edu',
        logoUrl: null,
        logoStatus: 'pending',
        logoApproved: false,
        isActive: true
      },
      {
        name: 'New York University',
        domain: 'nyu',
        fullDomain: 'nyu.edu',
        logoUrl: null,
        logoStatus: 'pending',
        logoApproved: false,
        isActive: true
      }
    ]);
    console.log(`✅ Created ${colleges.length} colleges`);
    
    // 3. Seed Users
    console.log('👥 Seeding users...');
    const users = await User.bulkCreate([
      // MIT users
      { name: 'Alice Johnson', email: 'alice@mit.edu', collegeId: 1 },
      { name: 'Bob Smith', email: 'bob@mit.edu', collegeId: 1 },
      { name: 'Charlie Brown', email: 'charlie@mit.edu', collegeId: 1 },
      
      // Stanford users
      { name: 'David Lee', email: 'david@stanford.edu', collegeId: 2 },
      { name: 'Emma Wilson', email: 'emma@stanford.edu', collegeId: 2 },
      { name: 'Frank Miller', email: 'frank@stanford.edu', collegeId: 2 },
      
      // Harvard users
      { name: 'Grace Davis', email: 'grace@harvard.edu', collegeId: 3 },
      { name: 'Henry Taylor', email: 'henry@harvard.edu', collegeId: 3 },
      
      // Berkeley users
      { name: 'Ivy Anderson', email: 'ivy@berkeley.edu', collegeId: 4 },
      { name: 'Jack Thomas', email: 'jack@berkeley.edu', collegeId: 4 },
      
      // Caltech users
      { name: 'Kate Martinez', email: 'kate@caltech.edu', collegeId: 5 },
      { name: 'Leo Garcia', email: 'leo@caltech.edu', collegeId: 5 },
      
      // Princeton users
      { name: 'Mia Rodriguez', email: 'mia@princeton.edu', collegeId: 6 },
      { name: 'Noah Hernandez', email: 'noah@princeton.edu', collegeId: 6 },
      
      // Yale users
      { name: 'Olivia Lopez', email: 'olivia@yale.edu', collegeId: 7 },
      { name: 'Peter Gonzalez', email: 'peter@yale.edu', collegeId: 7 },
      
      // Columbia users
      { name: 'Quinn Wilson', email: 'quinn@columbia.edu', collegeId: 8 },
      { name: 'Rachel Moore', email: 'rachel@columbia.edu', collegeId: 8 },
      
      // UChicago users
      { name: 'Sam Taylor', email: 'sam@uchicago.edu', collegeId: 9 },
      { name: 'Tina Anderson', email: 'tina@uchicago.edu', collegeId: 9 },
      
      // Cornell users
      { name: 'Uma Thomas', email: 'uma@cornell.edu', collegeId: 10 },
      { name: 'Victor Jackson', email: 'victor@cornell.edu', collegeId: 10 },
      
      // UPenn users
      { name: 'Wendy White', email: 'wendy@upenn.edu', collegeId: 11 },
      { name: 'Xavier Harris', email: 'xavier@upenn.edu', collegeId: 11 },
      
      // Duke users
      { name: 'Yara Martin', email: 'yara@duke.edu', collegeId: 12 },
      { name: 'Zack Thompson', email: 'zack@duke.edu', collegeId: 12 },
      
      // Northwestern users
      { name: 'Amy Garcia', email: 'amy@northwestern.edu', collegeId: 13 },
      { name: 'Ben Martinez', email: 'ben@northwestern.edu', collegeId: 13 },
      
      // JHU users
      { name: 'Chloe Robinson', email: 'chloe@jhu.edu', collegeId: 14 },
      { name: 'Daniel Clark', email: 'daniel@jhu.edu', collegeId: 14 },
      
      // CMU users
      { name: 'Emily Rodriguez', email: 'emily@cmu.edu', collegeId: 15 },
      { name: 'Felix Lewis', email: 'felix@cmu.edu', collegeId: 15 },
      
      // UMich users
      { name: 'Gina Lee', email: 'gina@umich.edu', collegeId: 16 },
      { name: 'Harry Walker', email: 'harry@umich.edu', collegeId: 16 },
      
      // UT Austin users
      { name: 'Iris Hall', email: 'iris@utexas.edu', collegeId: 17 },
      { name: 'James Allen', email: 'james@utexas.edu', collegeId: 17 },
      
      // Georgia Tech users
      { name: 'Kelly Young', email: 'kelly@gatech.edu', collegeId: 18 },
      { name: 'Liam King', email: 'liam@gatech.edu', collegeId: 18 },
      
      // UW users
      { name: 'Maya Wright', email: 'maya@uw.edu', collegeId: 19 },
      { name: 'Nathan Scott', email: 'nathan@uw.edu', collegeId: 19 },
      
      // NYU users
      { name: 'Olivia Green', email: 'olivia.g@nyu.edu', collegeId: 20 },
      { name: 'Paul Adams', email: 'paul@nyu.edu', collegeId: 20 }
    ]);
    console.log(`✅ Created ${users.length} users`);
    
    // Print summary
    console.log('\n📊 Seeding Summary:');
    console.log('═══════════════════════════════════════');
    console.log(`👤 Admin Users: ${adminUsers.length}`);
    console.log(`   - SUPER_ADMIN: 1 (username: admin, password: admin123)`);
    console.log(`   - EDITOR: 1 (username: editor, password: editor123)`);
    console.log(`   - VIEWER: 1 (username: viewer, password: viewer123)`);
    console.log(`\n🏫 Colleges: ${colleges.length}`);
    console.log(`   - Verified (approved): ${colleges.filter(c => c.logoStatus === 'verified').length}`);
    console.log(`   - Found (pending approval): ${colleges.filter(c => c.logoStatus === 'found').length}`);
    console.log(`   - Manual (uploaded by admin): ${colleges.filter(c => c.logoStatus === 'manual').length}`);
    console.log(`   - Not Found: ${colleges.filter(c => c.logoStatus === 'not_found').length}`);
    console.log(`   - Pending: ${colleges.filter(c => c.logoStatus === 'pending').length}`);
    console.log(`\n👥 Users: ${users.length}`);
    console.log('═══════════════════════════════════════\n');
    
    console.log('✅ Database seeding completed successfully!');
    console.log('\n🎯 Next Steps:');
    console.log('   1. Start the server: npm start');
    console.log('   2. Login to admin panel: http://localhost:3000/admin');
    console.log('   3. Use credentials: admin / admin123');
    console.log('   4. Test APIs: node test-webhook.js or node test-get-all-logos.js\n');
    
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  }
}

// Run seeding if this file is executed directly
if (require.main === module) {
  seedData()
    .then(() => {
      console.log('✅ Seeding completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Seeding failed:', error);
      process.exit(1);
    });
}

module.exports = { seedData };