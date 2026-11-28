const mongoose = require('mongoose');

const ACTIVITY_LEVELS = [
  'Sedentary',
  'Lightly Active',
  'Moderately Active',
  'Very Active',
  'Super Active'
];

const healthProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    age: {
      type: Number,
      required: [true, 'Age is required'],
      min: [1, 'Age must be at least 1 year'],
      max: [120, 'Age cannot exceed 120 years']
    },
    height: {
      type: Number, // Measured in centimeters (cm)
      required: [true, 'Height is required (in cm)'],
      min: [30, 'Height must be at least 30 cm'],
      max: [300, 'Height cannot exceed 300 cm']
    },
    weight: {
      type: Number, // Measured in kilograms (kg)
      required: [true, 'Weight is required (in kg)'],
      min: [10, 'Weight must be at least 10 kg'],
      max: [500, 'Weight cannot exceed 500 kg']
    },
    fitnessGoal: {
      type: String,
      required: [true, 'Fitness Goal is required'],
      trim: true,
      minlength: [2, 'Fitness Goal must be at least 2 characters'],
      maxlength: [100, 'Fitness Goal cannot exceed 100 characters']
    },
    activityLevel: {
      type: String,
      required: [true, 'Activity Level is required'],
      trim: true,
      set: function (val) {
        if (!val || typeof val !== 'string') return val;
        // Normalize capitalization (e.g., 'moderately active' -> 'Moderately Active')
        const matched = ACTIVITY_LEVELS.find(
          (level) => level.toLowerCase() === val.trim().toLowerCase()
        );
        return matched || val.trim();
      },
      enum: {
        values: ACTIVITY_LEVELS,
        message: `{VALUE} is not a supported activity level. Options: ${ACTIVITY_LEVELS.join(', ')}`
      }
    }
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        delete ret.__v;
        return ret;
      }
    },
    toObject: {
      virtuals: true,
      transform: function (doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

// Virtual calculation: BMI (Body Mass Index) = weight (kg) / (height (m))^2
healthProfileSchema.virtual('bmi').get(function () {
  if (this.height && this.weight) {
    const heightInMeters = this.height / 100;
    return Number((this.weight / (heightInMeters * heightInMeters)).toFixed(1));
  }
  return null;
});

// Virtual calculation: BMI Category based on WHO standards
healthProfileSchema.virtual('bmiCategory').get(function () {
  const bmi = this.bmi;
  if (!bmi) return null;
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal weight';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
});

const HealthProfile = mongoose.model('HealthProfile', healthProfileSchema);

module.exports = {
  HealthProfile,
  ACTIVITY_LEVELS
};
