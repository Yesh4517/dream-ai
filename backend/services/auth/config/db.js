import mongoose from "mongoose";
import dns from "node:dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const connectDb = async () => {
    try {
        const uri = process.env.MONGODB_URI?.trim();

        console.log("URI loaded:", !!uri);
        console.log("Valid prefix:", 
            uri?.startsWith("mongodb+srv://") ||
            uri?.startsWith("mongodb://")
        );

        await mongoose.connect(uri);
        console.log("db connected");

    } catch (error) {
        console.log(`db error ${error}`);
    }
};

export default connectDb;