// Role definitions for AgeTrust Zimbabwe RBAC
// 8 user types matching the design system

const ROLES = {
  ATHLETE: 'athlete',
  GUARDIAN: 'guardian',
  FIELD_OPERATOR: 'field_operator',
  REGISTRAR: 'registrar',
  ADJUDICATOR: 'adjudicator',
  SPECTATOR: 'spectator',
  ADMIN: 'admin',
  DHA_OFFICER: 'dha_officer',
};

// Permission matrix: role -> array of allowed permissions
const PERMISSIONS = {
  [ROLES.ATHLETE]: [
    'view:own_card',
    'view:public_eligibility',
    'submit:appeal',
    'view:notifications',
  ],
  [ROLES.GUARDIAN]: [
    'view:own_child_card',
    'consent:capture',
    'view:notifications',
    'submit:appeal',
  ],
  [ROLES.FIELD_OPERATOR]: [
    'verify:credential',
    'view:roster',
    'prefetch:roster',
    'report:camera_readiness',
    'view:offline_queue',
  ],
  [ROLES.REGISTRAR]: [
    'enrol:athlete',
    'capture:guardian',
    'capture:document',
    'capture:face',
    'view:risk_triage',
    'view:own_school_athletes',
    'view:own_registrations',
  ],
  [ROLES.ADJUDICATOR]: [
    'view:cases',
    'review:case',
    'decide:case',
    'view:decided_cases',
    'view:notifications',
  ],
  [ROLES.SPECTATOR]: [
    'view:public_eligibility',
  ],
  [ROLES.ADMIN]: [
    'view:dashboard',
    'view:fraud_alerts',
    'view:audit_logs',
    'manage:schools',
    'manage:registrars',
    'view:athlete_detail',
    'revoke:credential',
    'view:policy',
    'manage:policy',
    'trigger:reenrolment',
    'view:cohort_anomaly',
    'manage:retention',
    'manage:settings',
  ],
  [ROLES.DHA_OFFICER]: [
    'lookup:registry',
    'verify:manual',
    'view:anchor_audit',
  ],
};

// Role hierarchy for inheritance (higher roles inherit lower permissions)
const ROLE_HIERARCHY = {
  [ROLES.ADMIN]: [ROLES.REGISTRAR, ROLES.FIELD_OPERATOR, ROLES.ADJUDICATOR],
  [ROLES.REGISTRAR]: [ROLES.FIELD_OPERATOR],
  [ROLES.ADJUDICATOR]: [],
  [ROLES.FIELD_OPERATOR]: [],
  [ROLES.GUARDIAN]: [],
  [ROLES.ATHLETE]: [],
  [ROLES.SPECTATOR]: [],
  [ROLES.DHA_OFFICER]: [],
};

// Get all permissions for a role including inherited
const getPermissions = (role) => {
  const direct = PERMISSIONS[role] || [];
  const inherited = (ROLE_HIERARCHY[role] || []).flatMap(getPermissions);
  return [...new Set([...direct, ...inherited])];
};

// Check if a role has a specific permission
const hasPermission = (role, permission) => {
  return getPermissions(role).includes(permission);
};

// Check if a role can access a route
const ROUTE_PERMISSIONS = {
  '/': [ROLES.ATHLETE, ROLES.GUARDIAN, ROLES.FIELD_OPERATOR, ROLES.REGISTRAR, ROLES.ADJUDICATOR, ROLES.SPECTATOR, ROLES.ADMIN, ROLES.DHA_OFFICER],
  '/dashboard': [ROLES.ADMIN],
  '/register': [ROLES.REGISTRAR, ROLES.ADMIN],
  '/verify': [ROLES.FIELD_OPERATOR, ROLES.ADMIN, ROLES.REGISTRAR],
  '/logs': [ROLES.ADMIN],
  '/fraud-alerts': [ROLES.ADMIN],
  '/team-card/:did': [ROLES.ATHLETE, ROLES.GUARDIAN, ROLES.FIELD_OPERATOR, ROLES.REGISTRAR, ROLES.ADJUDICATOR, ROLES.SPECTATOR, ROLES.ADMIN, ROLES.DHA_OFFICER],
  '/privacy': [ROLES.ATHLETE, ROLES.GUARDIAN, ROLES.FIELD_OPERATOR, ROLES.REGISTRAR, ROLES.ADJUDICATOR, ROLES.SPECTATOR, ROLES.ADMIN, ROLES.DHA_OFFICER],
  '/cases': [ROLES.ADJUDICATOR, ROLES.ADMIN],
  '/schools': [ROLES.ADMIN],
  '/registrars': [ROLES.ADMIN],
  '/athlete/:did': [ROLES.ADMIN, ROLES.REGISTRAR],
  '/camera-check': [ROLES.FIELD_OPERATOR, ROLES.ADMIN],
  '/roster': [ROLES.FIELD_OPERATOR, ROLES.ADMIN],
  '/offline-queue': [ROLES.FIELD_OPERATOR, ROLES.ADMIN],
  '/eligibility/:did': [ROLES.ATHLETE, ROLES.GUARDIAN, ROLES.FIELD_OPERATOR, ROLES.REGISTRAR, ROLES.ADJUDICATOR, ROLES.SPECTATOR, ROLES.ADMIN, ROLES.DHA_OFFICER],
  '/appeal': [ROLES.ATHLETE, ROLES.GUARDIAN],
  '/notifications': [ROLES.ATHLETE, ROLES.GUARDIAN, ROLES.ADJUDICATOR],
  '/freeze/:did': [ROLES.REGISTRAR, ROLES.ADMIN],
  '/decide/:caseId': [ROLES.ADJUDICATOR, ROLES.ADMIN],
  '/panel-notifications': [ROLES.ADJUDICATOR, ROLES.ADMIN],
  '/registry-docs': [ROLES.DHA_OFFICER, ROLES.ADMIN],
  '/anchor-audit': [ROLES.DHA_OFFICER, ROLES.ADMIN],
};

const canAccessRoute = (role, path) => {
  // Match dynamic routes
  const pattern = path.replace(/:[^/]+/g, '[^/]+');
  const regex = new RegExp(`^${pattern}$`);
  for (const [route, roles] of Object.entries(ROUTE_PERMISSIONS)) {
    const routePattern = route.replace(/:[^/]+/g, '[^/]+');
    if (new RegExp(`^${routePattern}$`).test(path)) {
      return roles.includes(role);
    }
  }
  return false;
};

module.exports = { ROLES, PERMISSIONS, ROLE_HIERARCHY, getPermissions, hasPermission, ROUTE_PERMISSIONS, canAccessRoute };