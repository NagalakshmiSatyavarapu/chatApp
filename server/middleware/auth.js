import User from "../models/User.js";
import jwt from "jsonwebtoken";

export const protectRoute = async (req, res, next) => {
    try {
        // FIX: Correct way to read the token
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.json({ success: false, message: "No token provided" });
        }

        const token = authHeader.split(" ")[1];

        // verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // get user
        const user = await User.findById(decoded.userId).select("-password");

        if (!user) return res.json({ success: false, message: "User not found" });

        req.user = user;
        next();

    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};
