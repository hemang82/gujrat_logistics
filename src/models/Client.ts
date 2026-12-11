import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IClientPackagingRate {
  packaging: string;
  rate: number;
  basis: 'N' | 'W';
}

export interface IClient extends Document {
  logisticId?: mongoose.Types.ObjectId;
  name: string;
  address?: string;
  phone?: string;
  gstin?: string;
  contactPerson?: string;
  packagingRates?: IClientPackagingRate[];
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: mongoose.Types.ObjectId;
}

const ClientPackagingRateSchema = new Schema<IClientPackagingRate>(
  {
    packaging: { type: String, required: true, trim: true },
    rate: { type: Number, required: true, min: 0 },
    basis: { type: String, enum: ['N', 'W'], default: 'N' },
  },
  { _id: false }
);

const ClientSchema = new Schema<IClient>(
  {
    logisticId: { type: Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, required: true, unique: true },
    address: { type: String },
    phone: { type: String },
    gstin: { type: String },
    contactPerson: { type: String },
    packagingRates: { type: [ClientPackagingRateSchema], default: [] },
    isActive: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

const Client: Model<IClient> = mongoose.models.Client || mongoose.model<IClient>('Client', ClientSchema);
export default Client;
