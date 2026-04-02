const getStudentImageUrl = (fileName) => {
    if (!fileName) return null;
    return `${process.env.IMAGEKIT_URL_ENDPOINT}/students/${fileName}`;
};

const getBookImageUrl = (fileName) => {
    if (!fileName) return null;
    return `${process.env.IMAGEKIT_URL_ENDPOINT}/${fileName}`;
};
const getImagekitUrl = (filePath) => {
    if (!filePath) return null;
    return `${process.env.IMAGEKIT_URL_ENDPOINT}${filePath}`;
};

module.exports = {
    getStudentImageUrl,
    getBookImageUrl,
    getImagekitUrl,
};



