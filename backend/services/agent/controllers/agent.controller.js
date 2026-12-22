import axios from "axios"
import { graph } from "../graph/graph.js"
import { addMessage } from "../config/memory.js"
import redis from "../../../shared/redis/redis.js"
import fs from "fs"
import path from "path"

const FILES_DIR = path.resolve("./generated")
if (!fs.existsSync(FILES_DIR)) fs.mkdirSync(FILES_DIR, { recursive: true })

export const downloadFile = (req, res) => {
    const filename = req.params.filename
    // Sanitize filename to prevent path traversal
    const safe = path.basename(filename)
    const filepath = path.join(FILES_DIR, safe)
    if (!fs.existsSync(filepath)) {
        return res.status(404).json({ message: "File not found or expired" })
    }
    const ext = path.extname(safe).toLowerCase()
    const mimeMap = {
        ".pdf": "application/pdf",
        ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation"
    }
    res.setHeader("Content-Type", mimeMap[ext] || "application/octet-stream")
    res.setHeader("Content-Disposition", `attachment; filename="${safe}"`)
    res.sendFile(filepath)
}

export const agent=async (req,res,next) => {
    try {
        const {prompt,conversationId,agent}=req.body
        const file=req.file
        console.log("file",file)
        const userId=req.headers["x-user-id"]
        await axios.post(`${process.env.CHAT_SERVICE}/save-message`,{
            conversationId,role:"user",content:prompt
        })
        const result=await graph.invoke({
            prompt,conversationId,agent,userId,file
        })
        console.log("result",result)
        await addMessage(conversationId,"user",prompt)
        await addMessage(conversationId,"assistant",result.aiResponse)

        // Truncate base64 data URLs before saving to DB to avoid payload size issues
        const contentToSave = result?.aiResponse?.length > 5000
            ? result.aiResponse.replace(/\(data:[^)]{100,}\)/g, "(file-generated)")
            : result?.aiResponse

        await axios.post(`${process.env.CHAT_SERVICE}/save-message`,{
            conversationId,role:"assistant",content:contentToSave,images:result?.images,artifacts:result?.artifacts
        })
        return res.status(200).json({
            answer:result?.aiResponse,
            images:result?.images,
            artifacts:result?.artifacts
        })
       
    } catch (error) {
       next(error)
    }
}