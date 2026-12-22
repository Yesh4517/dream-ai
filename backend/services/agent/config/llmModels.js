import { ChatGroq } from "@langchain/groq"
import { ChatGoogleGenerativeAI } from "@langchain/google-genai"
import { ChatOpenRouter } from "@langchain/openrouter";

export const getModel = async (agent) => {
    switch (agent) {
        case "chat":
        case "search":
        case "router":
        case "intent":
        case "pdf":
        case "ppt":
        default:
            return new ChatGroq({
                model: "openai/gpt-oss-120b",
                apiKey: process.env.GROQ_API_KEY
            })

        case "coding":
            // Use Groq as fallback since OpenRouter has rate limits
            return new ChatGroq({
                model: "openai/gpt-oss-120b",
                apiKey: process.env.GROQ_API_KEY,
                maxTokens: 8000
            })

        case "imageAnalyzer":
            return new ChatGoogleGenerativeAI({
                model: "gemini-2.5-flash",
                apiKey: process.env.GOOGLE_API_KEY
            })
    }
}
