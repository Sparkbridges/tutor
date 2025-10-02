import crypto from "crypto";  
import {createMeeting} from "./create.js"; // Adjust the path as necessary


const BBB_SECRET = process.env.BBB_SECRET; // your shared secret
const BBB_BASE_URL = process.env.BBB_URL;

/**
 * Generate a BBB join URL
 * @param {string} fullName - The display name of the user
 * @param {string} meetingID - The meeting ID
 * @param {string} password - The attendee or moderator password
 * @returns {string} - Join URL
 */
function generateJoinURL(fullName, meetingID, password) {
  const query = `fullName=${encodeURIComponent(fullName)}&meetingID=${meetingID}&password=${password}`;
  const toHash = "join" + query + BBB_SECRET;

  const checksum = crypto.createHash("sha1").update(toHash).digest("hex");
  return `${BBB_BASE_URL}/join?${query}&checksum=${checksum}`;
}

async function testurl() {
  const { attendeePW, moderatorPW, meetingID } = await createMeeting("test723", "Demos Meetings");
  console.log("Attendee Password:", attendeePW);
  console.log("Moderator Password:", moderatorPW);
  const attendeeURL = generateJoinURL("ifeade", "test723", attendeePW);
  const moderatorURL = generateJoinURL("rahman", "test723", moderatorPW);
  console.log("Attendee URL:", attendeeURL);
  console.log("Moderator URL:", moderatorURL);
}

await testurl();
