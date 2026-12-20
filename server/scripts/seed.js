// Fills the database with sample applications for demos. Usage: npm run seed
const env = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const Application = require('../src/models/Application');

const daysFromNow = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

const samples = [
  { company: 'Frigga Cloud', role: 'Software Developer Intern', status: 'Assessment', jobType: 'Internship', priority: 'High', location: 'Remote', appliedDate: daysFromNow(-2), notes: 'MERN take-home assignment, 72 hours.' },
  { company: 'Acme Analytics', role: 'Frontend Intern (React)', status: 'Applied', jobType: 'Internship', priority: 'Medium', location: 'Bengaluru', appliedDate: daysFromNow(-6) },
  { company: 'Northwind Systems', role: 'Backend Developer Intern', status: 'Interview', jobType: 'Internship', priority: 'High', location: 'Hyderabad', appliedDate: daysFromNow(-14), notes: 'Technical round scheduled - revise Node.js event loop.' },
  { company: 'Globex Labs', role: 'Associate Software Engineer', status: 'Wishlist', jobType: 'Full-time', priority: 'Medium', location: 'Pune', deadline: daysFromNow(4), appliedDate: daysFromNow(0) },
  { company: 'Initech', role: 'QA Automation Intern', status: 'Rejected', jobType: 'Internship', priority: 'Low', location: 'Chennai', appliedDate: daysFromNow(-30) },
  { company: 'Umbrella Tech', role: 'Full Stack Intern', status: 'Offer', jobType: 'Internship', priority: 'High', location: 'Remote', appliedDate: daysFromNow(-25), notes: 'Offer letter received; respond by Friday.' },
];

async function seed() {
  await connectDB(env.mongoUri);
  await Application.deleteMany({});
  // create() (not insertMany) so the status-history hook runs for each document.
  for (const sample of samples) await Application.create(sample);
  console.log(`Seeded ${samples.length} applications.`);
  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('Seeding failed:', err.message);
  await disconnectDB();
  process.exit(1);
});
