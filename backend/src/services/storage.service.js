const ImageKit = require("@imagekit/nodejs");
const client = new ImageKit({ privateKey: process.env.IMAGEKIT_PRIVATE_KEY });

async function uploadFile(file, extension) {
  const fileName = "music." + extension;
  return client.files.upload({
    file: await ImageKit.toFile(file.buffer, fileName, { type: file.mimetype }),
    fileName,
    folder: process.env.IMAGEKIT_FOLDER
  });
}

module.exports = { uploadFile };
