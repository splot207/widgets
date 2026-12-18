const { cookie } = require("./_auth");
module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Set-Cookie", cookie("", 0));
  res.statusCode = 204;
  res.end();
};
