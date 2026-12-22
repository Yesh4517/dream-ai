import express from "express"
import { agent } from "../controllers/agent.controller.js"
import { downloadFile } from "../controllers/agent.controller.js"
import multer from "../config/multer.js"

const router=express.Router()

router.post("/chat",multer.single("file"),agent)
router.get("/download/:filename", downloadFile)

export default router