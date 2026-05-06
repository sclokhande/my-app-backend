-- ############################################################################
-- INITIAL DATABASE SETUP SCRIPT FOR MY-APP-BACKEND
-- ############################################################################

-- 1. GLOBAL ROUTER DATABASE (global_db)
-- This database handles organization routing and global user authentication.

CREATE TABLE organizations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    tenant_db_name VARCHAR(255) NOT NULL UNIQUE,
    email VARCHAR(255),
    phone VARCHAR(255),
    address TEXT,
    primary_color VARCHAR(10) DEFAULT '#4f46e5',
    primary_hover VARCHAR(10) DEFAULT '#4338ca',
    secondary_color VARCHAR(10) DEFAULT '#818cf8',
    logo_url VARCHAR(255),
    created_by INTEGER NOT NULL DEFAULT 2,
    updated_by INTEGER NOT NULL DEFAULT 2,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_on TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    update_on TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE global_users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(255) NOT NULL UNIQUE,
    org_id INTEGER NOT NULL REFERENCES organizations(id),
    login_attempts INTEGER NOT NULL DEFAULT 0,
    lock_until TIMESTAMP WITH TIME ZONE,
    created_by INTEGER NOT NULL DEFAULT 2,
    updated_by INTEGER NOT NULL DEFAULT 2,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_on TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    update_on TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. TENANT DATABASE TEMPLATE
-- Run this structure in each tenant database (e.g., 'master_db', 'tenant_a_db').

CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    org_id INTEGER, -- NULL for global roles, numeric for tenant-specific
    created_by INTEGER NOT NULL DEFAULT 2,
    updated_by INTEGER NOT NULL DEFAULT 2,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_on TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    update_on TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE permissions (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    is_global BOOLEAN NOT NULL DEFAULT FALSE,
    created_by INTEGER NOT NULL DEFAULT 2,
    updated_by INTEGER NOT NULL DEFAULT 2,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_on TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    update_on TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "RolePermissions" (
    role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id INTEGER NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    created_by INTEGER NOT NULL DEFAULT 2,
    updated_by INTEGER NOT NULL DEFAULT 2,
    created_on TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    update_on TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(255),
    role VARCHAR(50) DEFAULT 'user',
    status VARCHAR(50) DEFAULT 'active',
    org_id INTEGER NOT NULL,
    login_attempts INTEGER NOT NULL DEFAULT 0,
    lock_until TIMESTAMP WITH TIME ZONE,
    created_by INTEGER NOT NULL DEFAULT 2,
    updated_by INTEGER NOT NULL DEFAULT 2,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_on TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    update_on TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE audit_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER,
    username VARCHAR(255),
    org_id INTEGER,
    action VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL,
    endpoint TEXT NOT NULL,
    status_code INTEGER NOT NULL,
    ip_address VARCHAR(45),
    payload JSONB,
    response_time INTEGER,
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. INITIAL SEED DATA (Run in global_db first)

INSERT INTO organizations (name, tenant_db_name, primary_color, primary_hover, secondary_color) 
VALUES ('Master Organization', 'master_db', '#4f46e5', '#4338ca', '#818cf8');

INSERT INTO global_users (username, org_id) 
VALUES ('superadmin', 1);

-- (Run in master_db or target tenant_db)
-- Create Permissions
INSERT INTO permissions (name, is_global) VALUES 
('view_user', TRUE),
('view_org_user', FALSE),
('create_user', TRUE),
('create_org_user', FALSE),
('update_user', TRUE),
('update_org_user', FALSE),
('delete_user', TRUE),
('delete_org_user', FALSE),
('view_role', FALSE),
('create_role', FALSE),
('update_role', FALSE),
('delete_role', FALSE),
('view_permission', TRUE),
('create_permission', TRUE),
('update_permission', TRUE),
('view_own_org', FALSE),
('update_own_org', FALSE),
('view_orgs', TRUE),
('view_audit_logs', TRUE);

-- Create Superadmin Role
INSERT INTO roles (name, org_id) VALUES ('superadmin', NULL);

-- Assign All Permissions to Superadmin Role
INSERT INTO "RolePermissions" (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'superadmin' AND r.org_id IS NULL;

-- Create Initial User
-- Note: Replace 'HASHED_PASSWORD' with a bcrypt hash of your chosen password.
-- Example: $2a$10$YourHashedPasswordHere... (The hashed version of your password)
INSERT INTO users (username, password, role, org_id, name, status) 
VALUES ('superadmin', 'HASHED_PASSWORD', 'superadmin', 1, 'System Administrator', 'active');
