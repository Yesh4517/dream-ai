import express from "express"
import { agent } from "../controllers/agent.controller.js"
import { downloadFile } from "../controllers/agent.controller.js"
import multer from "../config/multer.js"
import path from "path"

const router=express.Router()

// Serve generated files statically as well (backup)
router.use("/generated", express.static(path.resolve("./generated")))

router.post("/chat",multer.single("file"),agent)
router.get("/download/:filename", downloadFile)

export default router