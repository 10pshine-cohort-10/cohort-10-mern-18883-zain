import { model, Schema, Types } from "mongoose";

export interface INote {
  title: string;
  content: string;
  user: Types.ObjectId;
}

const noteSchema = new Schema<INote>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      default: "",
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

noteSchema.index({ user: 1 });

const Note = model<INote>("Note", noteSchema);

export default Note;
