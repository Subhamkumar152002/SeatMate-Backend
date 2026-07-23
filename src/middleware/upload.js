const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("../config/cloudinary");

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req, file) => ({
    folder: "SeatMate_Profile",
    resource_type: "image",
    allowed_formats: ["jpg", "jpeg", "png"],
  }),
});

const upload = multer({ storage });

module.exports = upload;