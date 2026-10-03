// Run every test in a zone with DST so the DST planner cases always execute
// (workers inherit this env). The rest of the suite is zone-independent.
module.exports = () => {
  process.env.TZ = 'America/New_York';
};
