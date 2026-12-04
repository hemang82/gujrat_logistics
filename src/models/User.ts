import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  password?: string;
  plainPassword?: string;
  role: 'superadmin' | 'logistic' | 'branch' | 'admin' | 'manager' | 'accountant' | 'driver';
  phone?: string;
  logisticId?: mongoose.Types.ObjectId | any;
  branch?: mongoose.Types.ObjectId | any;
  bookingBranch?: mongoose.Types.ObjectId | any;
  ewbApiAccess?: boolean;
  ewbApiQuota?: number;
  
  // Logistic Profile Fields
  companyLogo?: string;
  gstNumber?: string;
  transporterId?: string;
  panNumber?: string;
  receivingPin?: string;
  printSettings?: {
    enableCustomPrint?: boolean;
    defaultMode?: 'digital' | 'preprinted';
    stationeryImage?: string;
    slip2OffsetY?: number;
    slip3OffsetY?: number;
    fields?: Array<{
      key: string;
      label: string;
      x: number;
      y: number;
      fontSize?: number;
      bold?: boolean;
      visible?: boolean;
    }>;
  };
  
  permissions?: {
    bookings?: {
      canView?: boolean;
      canAdd?: boolean;
      canEdit?: boolean;
      canDelete?: boolean;
    };
    challans?: {
      canView?: boolean;
      canAdd?: boolean;
      canEdit?: boolean;
      canDelete?: boolean;
    };
  };

  isDeleted?: boolean;
  isActive?: boolean;
  createdAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String }, // Hashed password
    plainPassword: { type: String },
    role: {
      type: String,
      enum: ['superadmin', 'logistic', 'branch', 'admin', 'manager', 'accountant', 'driver'],
      default: 'branch',
    },
    phone: { type: String },
    logisticId: { type: Schema.Types.ObjectId, ref: 'User' },
    branch: { type: Schema.Types.ObjectId, ref: 'Branch' },
    bookingBranch: { type: Schema.Types.ObjectId, ref: 'Branch' },
    ewbApiAccess: { type: Boolean, default: false },
    ewbApiQuota: { type: Number, default: 0 },
    
    // Logistic Profile Fields
    companyLogo: { type: String },
    gstNumber: { type: String },
    transporterId: { type: String },
    panNumber: { type: String },
    receivingPin: { type: String, default: '1234' },
    printSettings: {
      type: Schema.Types.Mixed,
      default: {
        enableCustomPrint: false,
        defaultMode: 'digital',
        stationeryImage: '',
        slip2OffsetY: 33.33,
        slip3OffsetY: 66.66,
        fields: [],
      },
    },
    permissions: {
      type: Schema.Types.Mixed,
      default: {
        bookings: {
          canView: true,
          canAdd: true,
          canEdit: true,
          canDelete: false
        },
        challans: {
          canView: true,
          canAdd: true,
          canEdit: true,
          canDelete: false
        }
      }
    },
    isDeleted: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

if (mongoose.models.User) {
  delete mongoose.models.User;
}
const User: Model<IUser> = mongoose.model<IUser>('User', UserSchema);
export default User;
