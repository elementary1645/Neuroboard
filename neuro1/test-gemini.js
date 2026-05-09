const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require("fs");
const envFile = fs.readFileSync(".env.local", "utf8");
const match = envFile.match(/GEMINI_API_KEY=(.+)/);
if (match) process.env.GEMINI_API_KEY = match[1].trim();

async function test() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("No API key");
    return;
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  try {
    const result = await model.generateContent("Hello, what model are you?");
    console.log(result.response.text());
  } catch (e) {
    console.error("Error:", e.message);
  }
}
test();
