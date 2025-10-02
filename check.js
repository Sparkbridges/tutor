const crypto = require("crypto");

const secret = process.env.BBB_SECRET;  // paste your BBB secret here
const callName = "getRecordings";
const queryString = "limit=10";
//const toHash = 'joinfullName=ifeade&meetingID=test323';

const checksum = crypto
  .createHash("sha1")
  .update(callName + queryString + secret)
  .digest("hex");

console.log("Checksum:", checksum);
