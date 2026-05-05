-- Widen profile_image_url to store base64-encoded images (up to 16 MB)
-- (Hibernate ddl-auto=update does not change existing column types, so this is needed)
ALTER TABLE users MODIFY COLUMN profile_image_url MEDIUMTEXT NULL;

-- NOTE: knowledge_rating, communication_rating, helpfulness_rating columns on reviews
-- are added automatically by Hibernate ddl-auto=update from the Review entity.
-- The feedback table is also created automatically from the Feedback entity.
-- Admin user management and engagement metrics use existing tables (no DDL needed).
