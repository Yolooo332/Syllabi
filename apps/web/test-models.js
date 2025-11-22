const { GoogleGenerativeAI } = require("@google/generative-ai");
require("dotenv").config({ path: ".env.local" });

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function listModels() {
  try {
    console.log("Fetching available models...\n");

    const models = await genAI.listModels();

    console.log("Available models that support generateContent:\n");

    for await (const model of models) {
      if (model.supportedGenerationMethods.includes("generateContent")) {
        console.log(`✓ ${model.name}`);
        console.log(`  Display Name: ${model.displayName}`);
        console.log(`  Description: ${model.description}`);
        console.log(`  Supported Methods: ${model.supportedGenerationMethods.join(", ")}`);
        console.log("");
      }
    }
  } catch (error) {
    console.error("Error listing models:", error.message);
  }
}

listModels();
