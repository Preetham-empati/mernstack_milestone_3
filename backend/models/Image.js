import mongoose from 'mongoose';

const imageSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide a title for the image'],
      trim: true,
      maxlength: [100, 'Title cannot be more than 100 characters'],
    },
    filename: {
      type: String,
      required: [true, 'Filename is required'],
    },
    imageUrl: {
      type: String,
      required: [true, 'Image URL is required'],
    },
    size: {
      type: Number,
      required: [true, 'Image size is required'],
    },
  },
  {
    timestamps: true,
  }
);

const Image = mongoose.model('Image', imageSchema);

export default Image;
