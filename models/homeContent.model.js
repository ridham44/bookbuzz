const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    name: { type: String, required: true },
    college: { type: String, required: true },
    review: { type: String, required: true },
    rating: { type: Number, default: 5 }
});

const whyChooseSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    iconType: { type: String, default: 'default' } // can be used to map to different frontend icons if needed
});

const homeContentSchema = new mongoose.Schema({
    heroDepartments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Department' }],
    heroTrendingBranches: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Branch' }],
    stats: {
        students: { type: Number, default: 500 },
        booksExchanged: { type: Number, default: 4000 }
    },
    promoVideo: {
        videoUrl: { type: String, default: "https://www.w3schools.com/html/mov_bbb.mp4" },
        thumbnailUrl: { type: String, default: "https://images.unsplash.com/photo-1481627526705-0c2d750d44f1?auto=format&fit=crop&q=80&w=1200" }
    },
    bestSellers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Book' }],
    featuredCategories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Branch' }],
    featuredBundles: [{ type: mongoose.Schema.Types.ObjectId, ref: 'StudentBookBundle' }],
    semesterPackages: [{ type: mongoose.Schema.Types.ObjectId, ref: 'StudentBookBundle' }],
    featuredUniversities: [{ type: mongoose.Schema.Types.ObjectId, ref: 'University' }],
    whyChoose: [whyChooseSchema]
}, { timestamps: true });

module.exports = mongoose.model('HomeContent', homeContentSchema);
