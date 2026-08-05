const http = require('http');
const req = http.request({
  hostname: '18.61.148.28',
  port: 3000,
  path: '/api/v1/projects/project_demo_viraj_house',
  method: 'GET'
}, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => console.log(data));
});
req.end();
