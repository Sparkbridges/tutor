import axios from "axios";
import xml2js from "xml2js";
import fs from "fs";
import path from "path";
import { Storage } from "@google-cloud/storage";
import cron from "node-cron";
import crypto from "crypto";
import "dotenv/config";

// BBB config
const BBB_SECRET = process.env.BBB_SECRET; // your shared secret
const BBB_BASE_URL = process.env.BBB_URL;

// Google Cloud config
const storage = new Storage();
const bucketName = process.env.BUCKET_NAME; // change to your bucket name
const bucket = storage.bucket(bucketName);

// Generate checksum for BBB API
function checksum(apiCall) {
  return crypto
    .createHash("sha1")
    .update(apiCall + BBB_SECRET)
    .digest("hex");
}

// Get recordings from BBB
async function getRecordings() {
  const apiCall = "getRecordings";
  const checksumValue = checksum(apiCall);

  const url = `${BBB_BASE_URL}/${apiCall}?checksum=${checksumValue}`;
  const res = await axios.get(url);

  const parsed = await xml2js.parseStringPromise(res.data, { explicitArray: false });

  if (!parsed.response.recordings) {
    console.log("No recordings found.");
    return [];
  }

  let recordings = parsed.response.recordings.recording;
  if (!Array.isArray(recordings)) recordings = [recordings];

  return recordings.filter(r => r.published === "true");
}

// Save URL into a text file and upload to GCS
async function saveUrlAndUpload(url, recordID, formatType) {
  try {
    const fileName = `${recordID}/${formatType}-${Date.now()}.txt`;
    const tempFilePath = path.join("./tmp", `${formatType}-${Date.now()}.txt`);

    fs.writeFileSync(tempFilePath, url, "utf-8");

    await bucket.upload(tempFilePath, {
      destination: fileName,
      resumable: false,
      gzip: true,
    });

    console.log(`✅ Uploaded URL file ${fileName} to ${bucketName}`);
    return tempFilePath; // <-- return the path
  } catch (err) {
    console.error(`❌ Failed to upload ${url}`, err.message);
    return null;
  }
}
// Delete temp file
async function deleteTempFile(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`Deleted temp file: ${filePath}`);
    }
  } catch (err) {
    console.error(`Failed to delete temp file: ${filePath}`, err.message);
  }
}

// Main sync job
async function syncRecordings() {
  console.log("🔄 Checking for new recordings...");

  const recordings = await getRecordings();

  for (const rec of recordings) {
    const recordID = rec.recordID;
    const formats = rec.playback.format;

    const formatList = Array.isArray(formats) ? formats : [formats];

    for (const f of formatList) {
      const url = f.url;
      const type = f.type;

      console.log(`➡️ Found ${type} recording: ${url}`);
      const tempFilePath = await saveUrlAndUpload(url, recordID, type);
      if (tempFilePath) {
        await deleteTempFile(tempFilePath);
      }
    }
  }
}

// Schedule cron job every 10 minutes
cron.schedule("*/10 * * * *", () => {
  syncRecordings();
});

// Run immediately on start
syncRecordings();

