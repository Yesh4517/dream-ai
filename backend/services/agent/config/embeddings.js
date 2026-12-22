import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";

export const getEmbeddings = () => {
    return new GoogleGenerativeAIEmbeddings({
        model: "gemini-embedding-001",
        apiKey: process.env.GOOGLE_API_KEY
    })
}

// Lazy proxy for backward compat
export const embeddings = new Proxy({}, {
    get: (_, prop) => getEmbeddings()[prop]
})
