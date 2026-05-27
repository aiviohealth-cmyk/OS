-- Add new assessment types to the enum
ALTER TYPE patient_assessment_type ADD VALUE IF NOT EXISTS 'sturzrisiko';
ALTER TYPE patient_assessment_type ADD VALUE IF NOT EXISTS 'bmi';
ALTER TYPE patient_assessment_type ADD VALUE IF NOT EXISTS 'mini-cog';
