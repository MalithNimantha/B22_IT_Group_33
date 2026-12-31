const members = ['M01-224031A','M02-224250T','M03-224227F','M04-224240M','M05-224215R','M06-224084L'];
const profile = (paths, steps) => ({ paths, requireModule: ['ts-node/register'], require: ['features/support/**/*.ts', ...steps], format: ['progress'], publishQuiet: true });
const profiles = {
  smoke_api: profile(['features/smoke/api/**/*.feature'], ['features/smoke/api/**/*.ts']),
  smoke_ui: profile(['features/smoke/ui/**/*.feature'], ['features/smoke/ui/**/*.ts']),
};
for (const member of members) {
  for (const kind of ['api','ui','all']) {
    const paths = kind === 'all'
      ? [`features/members/${member}/api/**/*.feature`, `features/members/${member}/ui/**/*.feature`]
      : [`features/members/${member}/${kind}/**/*.feature`];
    profiles[`${member.split('-')[0]}_${kind.toUpperCase()}`] = profile(paths, [`features/members/${member}/steps/**/*.ts`]);
  }
}
module.exports = profiles;
