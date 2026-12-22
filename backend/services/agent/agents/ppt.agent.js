import { getModel } from "../config/llmModels.js"
import { generatePpt } from "../utils/generatePpt.js"
import { getFromS3 } from "../utils/getFromS3.js"
import { uploadToS3 } from "../utils/uploadToS3.js"
import { deductCredits } from "../utils/deductCredits.js"
import { checkAgentLimit } from "../config/agentLimit.js"

const sanitizeJson = (str) => {
    return str.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim()
}

export const pptAgent = async (state) => {
    try {
        await checkAgentLimit(state.userId, "ppt")

        const llm = await getModel("ppt")
        const prompt = `You are a professional presentation designer.

Return ONLY valid JSON. No markdown. No explanation. No code block.

Format:

{
  "title": "",
  "subtitle": "",
  "slides": [
    {
      "title": "",
      "points": ["", "", "", ""]
    }
  ]
}

Rules:
- Generate exactly 6 content slides.
- Each slide should have 4-6 concise bullet points.
- Return ONLY JSON starting with { and ending with }

Topic: ${state.prompt}`

        const res = await llm.invoke(prompt)
        let data
        try {
            data = JSON.parse(sanitizeJson(res.content))
        } catch (e) {
            throw new Error("LLM returned invalid JSON for PPT generation")
        }

        await deductCredits(state.userId, "ppt")

        const ppt = await generatePpt(data)
        const buffer = await ppt.write({ outputType: "nodebuffer" })

        const filename = `ppt-${Date.now()}.pptx`
        await uploadToS3(filename, buffer, "application/vnd.openxmlformats-officedocument.presentationml.presentation")
        const downloadUrl = await getFromS3(filename, 86400) // 24 hours in seconds

        return {
            ...state,
            aiResponse: `# ✅ Presentation Generated

**${data.title}**

📥 [Download PPT](${downloadUrl})

_Link expires in 24 hours._`
        }

    } catch (error) {
        console.log(error)
        return {
            ...state,
            aiResponse: error?.data?.message || "failed to generate ppt"
        }
    }
}
