const Razorpay = require('razorpay');
const crypto = require('crypto');
const Course = require('../models/Course');
const User = require('../models/User');

const instance = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
});

exports.createOrder = async (req, res) => {
    try {
        const course = await Course.findById(req.body.courseId);
        if (!course) return res.status(404).json({ msg: 'Course not found' });

        const options = {
            amount: course.price * 100, // amount in smallest currency unit
            currency: "INR",
            receipt: `receipt_order_${Date.now()}`
        };

        const order = await instance.orders.create(options);

        if (!order) return res.status(500).send("Some error occured");

        res.json(order);
    } catch (error) {
        res.status(500).send(error);
    }
};

exports.verifyPayment = async (req, res) => {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            courseId
        } = req.body;

        const body = razorpay_order_id + "|" + razorpay_payment_id;

        const expectedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(body.toString())
            .digest("hex");

        const isAuthentic = expectedSignature === razorpay_signature;

        if (isAuthentic) {
            // Enroll User
            const course = await Course.findById(courseId);
            if (!course) return res.status(404).json({ msg: 'Course not found' });

            const alreadyEnrolled = course.enrolledStudents.some(
                studentId => studentId.toString() === req.user.id.toString()
            );

            if (!alreadyEnrolled) {
                course.enrolledStudents.push(req.user.id);
                await course.save();
            }

            res.json({
                msg: "success",
                orderId: razorpay_order_id,
                paymentId: razorpay_payment_id
            });
        } else {
            res.status(400).json({
                msg: "failure",
            });
        }
    } catch (error) {
        res.status(500).send(error);
    }
};
