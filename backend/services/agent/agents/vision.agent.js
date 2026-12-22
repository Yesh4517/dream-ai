import { getModel } from "../config/llmModels.js"
import axios from "axios"
import { deductCredits } from "../utils/deductCredits.js"
import { checkAgentLimit } from "../config/agentLimit.js"

export const visionAgent = async (state) => {
    try {
        await checkAgentLimit(state.userId, "image")

        const llm = await getModel("image")
        const res = await llm.invoke(`
You are an elite AI image prompt engineer.

Convert the user request into a highly detailed image generation prompt.

Requirements:
- Cinematic lighting
- Professional composition
- Ultra realistic
- High detail
- Beautiful color palette
- Sharp focus
- 8K quality
- Photorealistic
- Depth of field
- Professional photography
- Stunning visuals

Return only the image prompt. No explanation.

User Request:
${state.prompt}
        `)

        const prompt = res.content.trim()
        const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1024&height=1024&nologo=true`

        // Verify the image URL is reachable
        await axios.head(imageUrl, { timeout: 10000 })

        await deductCredits(state.userId, "vision")

        return {
            ...state,
            aiResponse: `![Generated Image](${imageUrl})

📥 [Download Image](${imageUrl})`,
            images: [imageUrl]
        }

    } catch (error) {
        console.log(error)
        return {
            ...state,
            aiResponse: error?.data?.message || "failed to generate image"
        }
    }
}
