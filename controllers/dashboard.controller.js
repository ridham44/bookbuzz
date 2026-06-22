const status = require('../utils/statusCodes');
const Book = require('../models/book.model');
const Branch = require('../models/branch.model');
const StudentBookBundle = require('../models/studentBookBundle.model');
const University = require('../models/university.model');
const College = require('../models/college.model');
const Department = require('../models/department.model');
const { getImagekitUrl } = require('../utils/imageUrl');

exports.getHomeDashboard = async (req, res) => {
    try {
        const sections = [];

        // 1. Hero Section (Fetch dynamic tags from Departments)
        const departments = await Department.find({ status: 'Active', deletedAt: null })
            .limit(10)
            .select('name');
        
        const tags = departments.map(dep => dep.name);

        sections.push({
            sectionType: 'Hero',
            data: {
                tags: tags
            }
        });

        // 2. Stats Section
        const universitiesCount = await University.countDocuments({ status: 'Active', deletedAt: null });
        const collegesCount = await College.countDocuments({ status: 'Active', deletedAt: null });
        const studentsCount = 50000; // Mock or actual count from student model
        
        sections.push({
            sectionType: 'Stats',
            data: {
                universities: 3,
                colleges: 15,
                students: 500,
                booksExchanged: 4000
            }
        });

        // 3. Best Sellers Section (Top 5 Active books)
        const bestSellers = await Book.find({ status: 'Active', deletedAt: null })
            .sort({ createdAt: -1 })
            .limit(5)
            .select('title author sellingPrice coverImage');
            
        const processedBestSellers = bestSellers.map(b => ({
            ...b.toObject(),
            coverImage: b.coverImage ? getImagekitUrl(b.coverImage) : null
        }));

        sections.push({
            sectionType: 'BestSellers',
            data: processedBestSellers
        });

        // 4. Categories Section (Top 8 Active branches/categories)
        const categories = await Branch.find({ status: 'Active', deletedAt: null })
            .limit(8)
            .select('name image');
            
        const processedCategories = categories.map(c => ({
            ...c.toObject(),
            image: c.image ? getImagekitUrl(c.image) : null
        }));

        sections.push({
            sectionType: 'Categories',
            data: processedCategories
        });

        // 5. Book Bundles Section (Top 4 Active Admin bundles)
        const bundles = await StudentBookBundle.find({ status: 'active', bundleType: 'admin', deletedAt: null })
            .sort({ createdAt: -1 })
            .limit(4)
            .populate('bookIds', 'title author coverImage');
            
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
        const semesterPackages = await StudentBookBundle.find({ status: 'active', bundleType: 'admin', deletedAt: null })
            .sort({ createdAt: 1 }) // different sort or logic if needed, just getting 5
            .limit(5)
            .populate('bookIds', 'title author coverImage');
            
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
        
        // 7. College Partners Section (Now includes logo)
        const collegePartners = await College.find({ status: 'Active', deletedAt: null })
            .limit(6)
            .select('name logo');
            
        const processedCollegePartners = collegePartners.map(cp => ({
            ...cp.toObject(),
            logo: cp.logo ? getImagekitUrl(cp.logo) : null
        }));

        const staticPartners = [
            { _id: 'static-gu', name: 'Gujarat University', logo: null },
            { _id: 'static-gtu', name: 'GTU', logo: null },
            { _id: 'static-lju', name: 'LJ University', logo: null }
        ];

        const combinedPartners = [...processedCollegePartners];
        staticPartners.forEach(sp => {
            if (!combinedPartners.some(cp => cp.name.toLowerCase() === sp.name.toLowerCase())) {
                combinedPartners.push(sp);
            }
        });

        sections.push({
            sectionType: 'CollegePartners',
            data: combinedPartners
        });

        // 8. Reviews Section (Temp Data)
        const tempReviews = [
            {
                _id: "r1",
                name: "Meenal Patel",
                college: "RC COLLEGE OF COMMERCE",
                review: "This is to formally acknowledge the receipt of the invoice and to express my satisfaction with the overall purchasing experience. The process was smooth, professional, and well-managed.\n\nThe quality of the books is excellent and truly commendable. It is impressive to see such high standards being maintained at an accessible range.\n\nThank you for your dedication and sincere efforts in building such a meaningful initiative. Your work reflects commitment and reliability.\n\nWith appreciation,\nMeenal Patel",
                rating: 5
            },
            {
                _id: "r2",
                name: "Priya Patel",
                college: "GLS University",
                review: "Selling my old textbooks was seamless. The platform is super intuitive, and I got a great price for my BCOM books without any hassle.",
                rating: 5
            },
            {
                _id: "r3",
                name: "Rahul Desai",
                college: "Gujarat University",
                review: "The user interface is really modern and fast. I love how I can filter exactly by my department and semester.",
                rating: 4
            },
            {
                _id: "r4",
                name: "Sneha Iyer",
                college: "Gujarat University",
                review: "I highly recommend the book bundles. It saved me a lot of money and time searching for individual syllabus books.",
                rating: 5
            },
            {
                _id: "r5",
                name: "Karan Mehta",
                college: "LJ Institute of Engineering",
                review: "A fantastic initiative for students. Got my books delivered directly to my campus for free. Will definitely use again next semester!",
                rating: 4
            }
        ];

        sections.push({
            sectionType: 'Reviews',
            data: tempReviews
        });

        // 9. Promo Video Section (Temp Data)
        sections.push({
            sectionType: 'PromoVideo',
            data: {
                videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4", // temp video
                thumbnailUrl: "https://images.unsplash.com/photo-1481627526705-0c2d750d44f1?auto=format&fit=crop&q=80&w=1200"
            }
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
