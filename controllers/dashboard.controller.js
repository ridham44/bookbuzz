const status = require('../utils/statusCodes');
const Book = require('../models/book.model');
const Branch = require('../models/branch.model');
const StudentBookBundle = require('../models/studentBookBundle.model');
const University = require('../models/university.model');
const College = require('../models/college.model');
const Department = require('../models/department.model');
const { getImagekitUrl } = require('../utils/imageUrl');
const HomeContent = require('../models/homeContent.model');

const sortByIdArray = (docs, idArray) => {
    const idMap = new Map();
    docs.forEach(doc => idMap.set(doc._id.toString(), doc));
    return idArray.map(id => idMap.get(id.toString())).filter(Boolean);
};

exports.getHomeDashboard = async (req, res) => {
    try {
        const sections = [];

        // Fetch home content from DB (or create default if not exists)
        let homeContent = await HomeContent.findOne();
        if (!homeContent) {
            homeContent = await HomeContent.create({
                reviews: [
                    {
                        name: "Meenal Patel",
                        college: "RC COLLEGE OF COMMERCE",
                        review: "This is to formally acknowledge the receipt of the invoice and to express my satisfaction with the overall purchasing experience. The process was smooth, professional, and well-managed.\n\nThe quality of the books is excellent and truly commendable. It is impressive to see such high standards being maintained at an accessible range.\n\nThank you for your dedication and sincere efforts in building such a meaningful initiative. Your work reflects commitment and reliability.\n\nWith appreciation,\nMeenal Patel",
                        rating: 5
                    },
                    {
                        name: "Priya Patel",
                        college: "GLS University",
                        review: "Selling my old textbooks was seamless. The platform is super intuitive, and I got a great price for my BCOM books without any hassle.",
                        rating: 5
                    },
                    {
                        name: "Rahul Desai",
                        college: "Gujarat University",
                        review: "The user interface is really modern and fast. I love how I can filter exactly by my department and semester.",
                        rating: 4
                    },
                    {
                        name: "Sneha Iyer",
                        college: "Gujarat University",
                        review: "I highly recommend the book bundles. It saved me a lot of money and time searching for individual syllabus books.",
                        rating: 5
                    },
                    {
                        name: "Karan Mehta",
                        college: "LJ Institute of Engineering",
                        review: "A fantastic initiative for students. Got my books delivered directly to my campus for free. Will definitely use again next semester!",
                        rating: 4
                    }
                ],
                whyChoose: [
                    { title: "Affordable Books", description: "Get quality books at student-friendly prices" },
                    { title: "Internship Opportunities", description: "Access exclusive internship openings" },
                    { title: "Campus Based", description: "Tailored for your university and course" },
                    { title: "Student Friendly", description: "Built by students, for students" }
                ]
            });
        }

        // 1. Hero Section (Fetch dynamic tags from Departments + HomeContent text)
        let departments = [];
        if (homeContent.heroDepartments && homeContent.heroDepartments.length > 0) {
            const rawDepartments = await Department.find({ _id: { $in: homeContent.heroDepartments }, status: 'Active', deletedAt: null }).select('name');
            departments = sortByIdArray(rawDepartments, homeContent.heroDepartments);
        } else {
            departments = await Department.find({ status: 'Active', deletedAt: null }).limit(10).select('name');
        }
        const tags = departments.map(dep => dep.name);

        let branches = [];
        if (homeContent.heroTrendingBranches && homeContent.heroTrendingBranches.length > 0) {
            const rawBranches = await Branch.find({ _id: { $in: homeContent.heroTrendingBranches }, status: 'Active', deletedAt: null }).select('name');
            branches = sortByIdArray(rawBranches, homeContent.heroTrendingBranches);
        } else {
            branches = await Branch.find({ status: 'Active', deletedAt: null }).limit(4).select('name');
        }
        const trending = branches.map(br => br.name);

        sections.push({
            sectionType: 'Hero',
            data: {
                tags: tags,
                trending: trending
            }
        });

        // 2. Stats Section
        const universitiesCount = await University.countDocuments({ status: 'Active', deletedAt: null });
        const collegesCount = await College.countDocuments({ status: 'Active', deletedAt: null });
        
        sections.push({
            sectionType: 'Stats',
            data: {
                universities: universitiesCount,
                colleges: collegesCount,
                students: homeContent.stats.students,
                booksExchanged: homeContent.stats.booksExchanged
            }
        });

        // 3. Best Sellers Section
        let bestSellers = [];
        if (homeContent.bestSellers && homeContent.bestSellers.length > 0) {
            const rawBestSellers = await Book.find({ _id: { $in: homeContent.bestSellers }, status: 'Active', deletedAt: null })
                .select('title author sellingPrice coverImage');
            bestSellers = sortByIdArray(rawBestSellers, homeContent.bestSellers);
        } else {
            bestSellers = await Book.find({ status: 'Active', deletedAt: null })
                .sort({ createdAt: -1 })
                .limit(5)
                .select('title author sellingPrice coverImage');
        }
            
        const processedBestSellers = bestSellers.map(b => ({
            ...b.toObject(),
            coverImage: b.coverImage ? getImagekitUrl(b.coverImage) : null
        }));

        sections.push({
            sectionType: 'BestSellers',
            data: processedBestSellers
        });

        // 4. Categories Section
        let categories = [];
        if (homeContent.featuredCategories && homeContent.featuredCategories.length > 0) {
            const rawCategories = await Branch.find({ _id: { $in: homeContent.featuredCategories }, status: 'Active', deletedAt: null })
                .select('name image');
            categories = sortByIdArray(rawCategories, homeContent.featuredCategories);
        } else {
            categories = await Branch.find({ status: 'Active', deletedAt: null })
                .limit(8)
                .select('name image');
        }
            
        const processedCategories = categories.map(c => ({
            ...c.toObject(),
            image: c.image ? getImagekitUrl(c.image) : null
        }));

        sections.push({
            sectionType: 'Categories',
            data: processedCategories
        });

        // 5. Book Bundles Section
        let bundles = [];
        if (homeContent.featuredBundles && homeContent.featuredBundles.length > 0) {
            const rawBundles = await StudentBookBundle.find({ _id: { $in: homeContent.featuredBundles }, status: 'active', bundleType: 'admin', deletedAt: null })
                .populate('bookIds', 'title author coverImage');
            bundles = sortByIdArray(rawBundles, homeContent.featuredBundles);
        } else {
            bundles = await StudentBookBundle.find({ status: 'active', bundleType: 'admin', deletedAt: null })
                .sort({ createdAt: -1 })
                .limit(4)
                .populate('bookIds', 'title author coverImage');
        }
            
        const processedBundles = bundles.map(b => {
            const bundleObj = b.toObject();
            return {
                ...bundleObj,
                bookCount: bundleObj.bookIds ? bundleObj.bookIds.length : 0,
                bundleImage: bundleObj.bundleImage ? getImagekitUrl(bundleObj.bundleImage) : null,
                bookIds: (bundleObj.bookIds || []).map(book => ({
                    ...book,
                    coverImage: book.coverImage ? getImagekitUrl(book.coverImage) : null
                }))
            };
        });

        sections.push({
            sectionType: 'BookBundle',
            data: processedBundles
        });

        // 6. Semester Book Packages
        let semesterPackages = [];
        if (homeContent.semesterPackages && homeContent.semesterPackages.length > 0) {
            const rawSemesterPackages = await StudentBookBundle.find({ _id: { $in: homeContent.semesterPackages }, status: 'active', bundleType: 'admin', deletedAt: null })
                .populate('bookIds', 'title author coverImage');
            semesterPackages = sortByIdArray(rawSemesterPackages, homeContent.semesterPackages);
        } else {
            semesterPackages = await StudentBookBundle.find({ status: 'active', bundleType: 'admin', deletedAt: null })
                .sort({ createdAt: 1 }) // different sort or logic if needed, just getting 5
                .limit(5)
                .populate('bookIds', 'title author coverImage');
        }
            
        const processedSemesterPackages = semesterPackages.map(b => {
            const bundleObj = b.toObject();
            return {
                ...bundleObj,
                bookCount: bundleObj.bookIds ? bundleObj.bookIds.length : 0,
                bundleImage: bundleObj.bundleImage ? getImagekitUrl(bundleObj.bundleImage) : null,
                bookIds: (bundleObj.bookIds || []).map(book => ({
                    ...book,
                    coverImage: book.coverImage ? getImagekitUrl(book.coverImage) : null
                }))
            };
        });

        sections.push({
            sectionType: 'SemesterBookPackages',
            data: {
                title: 'Complete Semester Packages',
                description: 'Get all the books you need for your entire semester in one convenient package. Save up to 20% compared to buying individually.',
                packages: processedSemesterPackages
            }
        });
        
        // 7. College Partners Section (Now featuredUniversities)
        let universityPartners = [];
        if (homeContent.featuredUniversities && homeContent.featuredUniversities.length > 0) {
            const rawUniversityPartners = await University.find({ _id: { $in: homeContent.featuredUniversities }, status: 'Active', deletedAt: null })
                .select('name logo');
            universityPartners = sortByIdArray(rawUniversityPartners, homeContent.featuredUniversities);
        } else {
            universityPartners = await University.find({ status: 'Active', deletedAt: null })
                .limit(6)
                .select('name logo');
        }
            
        const processedUniversityPartners = universityPartners.map(up => ({
            ...up.toObject(),
            logo: up.logo ? getImagekitUrl(up.logo) : null
        }));

        sections.push({
            sectionType: 'CollegePartners',
            data: processedUniversityPartners
        });

        // 9. Promo Video Section
        sections.push({
            sectionType: 'PromoVideo',
            data: homeContent.promoVideo
        });

        // 10. Why Choose Section
        sections.push({
            sectionType: 'WhyChoose',
            data: homeContent.whyChoose
        });

        res.status(status.OK).json({
            success: true,
            message: 'Dashboard data fetched successfully',
            data: sections
        });
    } catch (error) {
        console.error('Error fetching home dashboard:', error);
        res.status(status.InternalServerError).json({
            success: false,
            message: 'Internal server error while fetching dashboard data',
            error: error.message
        });
    }
};

exports.getAdminHomeContent = async (req, res) => {
    try {
        let homeContent = await HomeContent.findOne();
        if (!homeContent) {
            homeContent = await HomeContent.create({});
        }
        res.status(status.OK).json({
            success: true,
            data: homeContent
        });
    } catch (error) {
        console.error('Error fetching admin home content:', error);
        res.status(status.InternalServerError).json({
            success: false,
            message: 'Failed to fetch home content'
        });
    }
};

exports.updateAdminHomeContent = async (req, res) => {
    try {
        const updateData = req.body;
        let homeContent = await HomeContent.findOne();
        if (!homeContent) {
            homeContent = new HomeContent();
        }

        if (updateData.heroDepartments !== undefined) homeContent.heroDepartments = updateData.heroDepartments;
        if (updateData.heroTrendingBranches !== undefined) homeContent.heroTrendingBranches = updateData.heroTrendingBranches;
        if (updateData.stats) homeContent.stats = updateData.stats;
        if (updateData.promoVideo) homeContent.promoVideo = updateData.promoVideo;
        if (updateData.featuredUniversities !== undefined) homeContent.featuredUniversities = updateData.featuredUniversities;
        if (updateData.whyChoose) homeContent.whyChoose = updateData.whyChoose;

        if (updateData.bestSellers !== undefined) homeContent.bestSellers = updateData.bestSellers;
        if (updateData.featuredCategories !== undefined) homeContent.featuredCategories = updateData.featuredCategories;
        if (updateData.featuredBundles !== undefined) homeContent.featuredBundles = updateData.featuredBundles;
        if (updateData.semesterPackages !== undefined) homeContent.semesterPackages = updateData.semesterPackages;

        await homeContent.save();

        res.status(status.OK).json({
            success: true,
            message: 'Home content updated successfully',
            data: homeContent
        });
    } catch (error) {
        console.error('Error updating admin home content:', error);
        res.status(status.InternalServerError).json({
            success: false,
            message: 'Failed to update home content'
        });
    }
};
