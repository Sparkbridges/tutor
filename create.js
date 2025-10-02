import axios from "axios";
import crypto from "crypto";
import xml2js from "xml2js";

const { parseStringPromise } = xml2js;

const BBB_SECRET = process.env.BBB_SECRET; // your shared secret
const BBB_BASE_URL = process.env.BBB_URL;

/**
 * Create a BBB meeting
 */
export async function createMeeting(meetingID, meetingName) {
  // Add your extra params here
  const extraParams = `&record=true&autoStartRecording=true&duration=3&lockSettingsDisableCam=true`;

  const query = `meetingID=${encodeURIComponent(meetingID)}&name=${encodeURIComponent(meetingName)}${extraParams}`;
  const toHash = "create" + query + BBB_SECRET;

  const checksum = crypto.createHash("sha1").update(toHash).digest("hex");
  const url = `${BBB_BASE_URL}/create?${query}&checksum=${checksum}`;

  try {
    const response = await axios.get(url);
    const result = await parseStringPromise(response.data);

    if (result.response.returncode[0] !== "SUCCESS") {
      throw new Error("Meeting creation failed: " + JSON.stringify(result.response));
    }

    return {
      attendeePW: result.response.attendeePW[0],
      moderatorPW: result.response.moderatorPW[0],
      meetingID: result.response.meetingID[0],
    };
  } catch (err) {
    console.error("Error creating meeting:", err.message);
    throw err;
  }
}
