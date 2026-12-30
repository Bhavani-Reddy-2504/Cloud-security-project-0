"""
CloudGuard — Remediation Strategy Registry

Deterministically maps a rule_id to a set of RemediationActions.
All strategies are explicitly allowlisted — no dynamic dispatch.
"""
from dataclasses import dataclass
from typing import Dict, List, Optional

from core.remediation.models import RemediationAction
from core.remediation.state import RemediationSafety


@dataclass
class RemediationStrategyContext:
    """
    Minimal context passed to a strategy for action generation.
    Avoids coupling strategy to the full Pydantic Finding model.
    """
    rule_id: str
    resource_id: str
    resource_type: str
    service: str
    account_id: str
    region: str
    provider_name: str


class RemediationStrategy:
    """
    Deterministically generates RemediationActions for a specific rule.
    """
    def __init__(
        self,
        rule_id: str,
        action_type: str,
        safety: RemediationSafety,
        description_template: str,
    ):
        self.rule_id = rule_id
        self.action_type = action_type
        self.safety = safety
        self.description_template = description_template

    def generate_actions(self, ctx: RemediationStrategyContext) -> List[RemediationAction]:
        """Generate deterministic actions based on context."""
        parameters = self._build_parameters(ctx)
        description = self.description_template.format(**parameters)

        return [
            RemediationAction(
                action_type=self.action_type,
                provider=ctx.provider_name,
                service=ctx.service,
                resource_identifier=ctx.resource_id,
                description=description,
                safety=self.safety,
                parameters=parameters,
            )
        ]

    def _build_parameters(self, ctx: RemediationStrategyContext) -> Dict:
        """Extract needed parameters from context."""
        rid = ctx.resource_id or ""

        # S3 rules
        if self.rule_id.startswith("S3-") or "s3" in self.rule_id.lower() or ctx.service == "s3":
            bucket_name = rid.split(":::")[-1].split("/")[-1].split(":")[-1]
            return {"bucket_name": bucket_name}

        # Security Group rules
        elif self.rule_id.startswith("SG-") or "sg" in self.rule_id.lower() or "security-group" in rid:
            group_id = rid.split("/")[-1]
            return {"group_id": group_id}

        # Lambda rules
        elif self.rule_id.startswith("LAM-") or "lambda" in self.rule_id.lower() or ctx.service == "lambda":
            function_name = rid.split(":")[-1].split("/")[-1]
            return {"function_name": function_name}

        # RDS rules
        elif self.rule_id.startswith("RDS-") or "rds" in self.rule_id.lower() or ctx.service == "rds":
            db_instance_id = rid.split(":")[-1].split("/")[-1]
            return {"db_instance_id": db_instance_id}

        # IAM rules
        elif self.rule_id.startswith("IAM-") or "iam" in self.rule_id.lower() or ctx.service == "iam":
            entity_name = rid.split("/")[-1].split(":")[-1]
            return {"entity_name": entity_name}

        # EC2 rules
        elif self.rule_id.startswith("EC2-") or "ec2" in self.rule_id.lower() or ctx.service == "ec2":
            instance_id = rid.split("/")[-1].split(":")[-1]
            return {"instance_id": instance_id}

        # CloudTrail rules
        elif self.rule_id.startswith("CT-") or "cloudtrail" in self.rule_id.lower() or ctx.service == "cloudtrail":
            trail_name = rid.split("/")[-1].split(":")[-1]
            return {"trail_name": trail_name}

        # VPC rules
        elif self.rule_id.startswith("VPC-") or "vpc" in self.rule_id.lower() or ctx.service == "vpc":
            vpc_id = rid.split("/")[-1].split(":")[-1]
            return {"vpc_id": vpc_id}

        return {}


# ─────────────────────────────────────────────────────────────────────────────
# Explicit Strategy Allowlist
# Only rules in this dict can be remediated. No implicit fallbacks.
# ─────────────────────────────────────────────────────────────────────────────
STRATEGIES: Dict[str, RemediationStrategy] = {
    # --- S3 Strategies ---
    "S3-001": RemediationStrategy(
        rule_id="S3-001",
        action_type="ENABLE_S3_PUBLIC_ACCESS_BLOCK",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Enable AWS S3 Public Access Block on bucket '{bucket_name}'.",
    ),
    "s3-public-access-block-disabled": RemediationStrategy(
        rule_id="s3-public-access-block-disabled",
        action_type="ENABLE_S3_PUBLIC_ACCESS_BLOCK",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Enable AWS S3 Public Access Block on bucket '{bucket_name}'.",
    ),
    "S3-002": RemediationStrategy(
        rule_id="S3-002",
        action_type="ENABLE_S3_PUBLIC_ACCESS_BLOCK",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove public ACLs and apply Public Access Block on bucket '{bucket_name}'.",
    ),
    "s3-bucket-public-read-write": RemediationStrategy(
        rule_id="s3-bucket-public-read-write",
        action_type="ENABLE_S3_PUBLIC_ACCESS_BLOCK",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove public ACLs and apply Public Access Block on bucket '{bucket_name}'.",
    ),
    "S3-003": RemediationStrategy(
        rule_id="S3-003",
        action_type="ENABLE_S3_PUBLIC_ACCESS_BLOCK",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove public read ACL grants on S3 bucket '{bucket_name}'.",
    ),
    "s3-bucket-public-read": RemediationStrategy(
        rule_id="s3-bucket-public-read",
        action_type="ENABLE_S3_PUBLIC_ACCESS_BLOCK",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove public read ACL grants on S3 bucket '{bucket_name}'.",
    ),
    "S3-004": RemediationStrategy(
        rule_id="S3-004",
        action_type="ENABLE_S3_PUBLIC_ACCESS_BLOCK",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove public write ACL grants on S3 bucket '{bucket_name}'.",
    ),
    "s3-bucket-public-write": RemediationStrategy(
        rule_id="s3-bucket-public-write",
        action_type="ENABLE_S3_PUBLIC_ACCESS_BLOCK",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove public write ACL grants on S3 bucket '{bucket_name}'.",
    ),
    "S3-005": RemediationStrategy(
        rule_id="S3-005",
        action_type="ENABLE_S3_SERVER_SIDE_ENCRYPTION",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Enable default AES-256 encryption on S3 bucket '{bucket_name}'.",
    ),
    "s3-server-side-encryption-disabled": RemediationStrategy(
        rule_id="s3-server-side-encryption-disabled",
        action_type="ENABLE_S3_SERVER_SIDE_ENCRYPTION",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Enable default AES-256 encryption on S3 bucket '{bucket_name}'.",
    ),
    "S3-006": RemediationStrategy(
        rule_id="S3-006",
        action_type="ENABLE_S3_VERSIONING",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Enable object versioning on S3 bucket '{bucket_name}'.",
    ),
    "s3-versioning-disabled": RemediationStrategy(
        rule_id="s3-versioning-disabled",
        action_type="ENABLE_S3_VERSIONING",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Enable object versioning on S3 bucket '{bucket_name}'.",
    ),
    "S3-007": RemediationStrategy(
        rule_id="S3-007",
        action_type="ENABLE_S3_VERSIONING",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Re-enable suspended versioning on S3 bucket '{bucket_name}'.",
    ),
    "s3-versioning-suspended": RemediationStrategy(
        rule_id="s3-versioning-suspended",
        action_type="ENABLE_S3_VERSIONING",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Re-enable suspended versioning on S3 bucket '{bucket_name}'.",
    ),
    "S3-008": RemediationStrategy(
        rule_id="S3-008",
        action_type="ENABLE_S3_VERSIONING",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Configure MFA delete and lifecycle protections on bucket '{bucket_name}'.",
    ),
    "s3-mfa-delete-disabled": RemediationStrategy(
        rule_id="s3-mfa-delete-disabled",
        action_type="ENABLE_S3_VERSIONING",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Configure MFA delete and lifecycle protections on bucket '{bucket_name}'.",
    ),
    "S3-009": RemediationStrategy(
        rule_id="S3-009",
        action_type="ENABLE_S3_PUBLIC_ACCESS_BLOCK",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Revoke public authenticated access on S3 bucket '{bucket_name}'.",
    ),

    # --- Security Group Strategies ---
    "SG-001": RemediationStrategy(
        rule_id="SG-001",
        action_type="DISABLE_SECURITY_GROUP_INGRESS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove open 0.0.0.0/0 SSH ingress rule from Security Group '{group_id}'.",
    ),
    "ec2-sg-open-ssh": RemediationStrategy(
        rule_id="ec2-sg-open-ssh",
        action_type="DISABLE_SECURITY_GROUP_INGRESS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove open 0.0.0.0/0 SSH ingress rule from Security Group '{group_id}'.",
    ),
    "SG-002": RemediationStrategy(
        rule_id="SG-002",
        action_type="DISABLE_SECURITY_GROUP_INGRESS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove open 0.0.0.0/0 RDP ingress rule from Security Group '{group_id}'.",
    ),
    "ec2-sg-open-rdp": RemediationStrategy(
        rule_id="ec2-sg-open-rdp",
        action_type="DISABLE_SECURITY_GROUP_INGRESS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove open 0.0.0.0/0 RDP ingress rule from Security Group '{group_id}'.",
    ),
    "SG-003": RemediationStrategy(
        rule_id="SG-003",
        action_type="DISABLE_SECURITY_GROUP_INGRESS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove open all-traffic ingress rule from Security Group '{group_id}'.",
    ),
    "ec2-sg-open-all-traffic": RemediationStrategy(
        rule_id="ec2-sg-open-all-traffic",
        action_type="DISABLE_SECURITY_GROUP_INGRESS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove open all-traffic ingress rule from Security Group '{group_id}'.",
    ),
    "SG-004": RemediationStrategy(
        rule_id="SG-004",
        action_type="DISABLE_SECURITY_GROUP_INGRESS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove open MySQL database ingress rule from Security Group '{group_id}'.",
    ),
    "ec2-sg-open-mysql": RemediationStrategy(
        rule_id="ec2-sg-open-mysql",
        action_type="DISABLE_SECURITY_GROUP_INGRESS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove open MySQL database ingress rule from Security Group '{group_id}'.",
    ),
    "SG-005": RemediationStrategy(
        rule_id="SG-005",
        action_type="DISABLE_SECURITY_GROUP_INGRESS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove open PostgreSQL database ingress rule from Security Group '{group_id}'.",
    ),
    "ec2-sg-open-postgres": RemediationStrategy(
        rule_id="ec2-sg-open-postgres",
        action_type="DISABLE_SECURITY_GROUP_INGRESS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove open PostgreSQL database ingress rule from Security Group '{group_id}'.",
    ),
    "SG-006": RemediationStrategy(
        rule_id="SG-006",
        action_type="DISABLE_SECURITY_GROUP_INGRESS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove open MSSQL database ingress rule from Security Group '{group_id}'.",
    ),
    "ec2-sg-open-mssql": RemediationStrategy(
        rule_id="ec2-sg-open-mssql",
        action_type="DISABLE_SECURITY_GROUP_INGRESS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove open MSSQL database ingress rule from Security Group '{group_id}'.",
    ),
    "SG-007": RemediationStrategy(
        rule_id="SG-007",
        action_type="DISABLE_SECURITY_GROUP_INGRESS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove open Redis ingress rule from Security Group '{group_id}'.",
    ),
    "ec2-sg-open-redis": RemediationStrategy(
        rule_id="ec2-sg-open-redis",
        action_type="DISABLE_SECURITY_GROUP_INGRESS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove open Redis ingress rule from Security Group '{group_id}'.",
    ),
    "SG-008": RemediationStrategy(
        rule_id="SG-008",
        action_type="DISABLE_SECURITY_GROUP_INGRESS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove open Elasticsearch ingress rule from Security Group '{group_id}'.",
    ),
    "ec2-sg-open-elasticsearch": RemediationStrategy(
        rule_id="ec2-sg-open-elasticsearch",
        action_type="DISABLE_SECURITY_GROUP_INGRESS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove open Elasticsearch ingress rule from Security Group '{group_id}'.",
    ),

    # --- Lambda Strategies ---
    "LAM-001": RemediationStrategy(
        rule_id="LAM-001",
        action_type="REMOVE_LAMBDA_PUBLIC_PERMISSION",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove public invocation permission from Lambda function '{function_name}'.",
    ),
    "lambda-public-resource-policy": RemediationStrategy(
        rule_id="lambda-public-resource-policy",
        action_type="REMOVE_LAMBDA_PUBLIC_PERMISSION",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Remove public invocation permission from Lambda function '{function_name}'.",
    ),
    "LAM-002": RemediationStrategy(
        rule_id="LAM-002",
        action_type="REMOVE_LAMBDA_PUBLIC_PERMISSION",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Purge cleartext secret environment variables from Lambda function '{function_name}'.",
    ),
    "LAM-003": RemediationStrategy(
        rule_id="LAM-003",
        action_type="REMOVE_LAMBDA_PUBLIC_PERMISSION",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Upgrade deprecated runtime to supported version for Lambda function '{function_name}'.",
    ),
    "LAM-004": RemediationStrategy(
        rule_id="LAM-004",
        action_type="DETACH_LAMBDA_ADMIN_ROLE_POLICY",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Detach AdministratorAccess policy and apply least-privilege role to Lambda function '{function_name}'.",
    ),
    "lambda-admin-execution-role": RemediationStrategy(
        rule_id="lambda-admin-execution-role",
        action_type="DETACH_LAMBDA_ADMIN_ROLE_POLICY",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Detach AdministratorAccess policy and apply least-privilege role to Lambda function '{function_name}'.",
    ),
    "LAM-005": RemediationStrategy(
        rule_id="LAM-005",
        action_type="REMOVE_LAMBDA_PUBLIC_PERMISSION",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Configure strict execution timeout on Lambda function '{function_name}'.",
    ),
    "LAM-006": RemediationStrategy(
        rule_id="LAM-006",
        action_type="REMOVE_LAMBDA_PUBLIC_PERMISSION",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Enable AWS X-Ray active tracing on Lambda function '{function_name}'.",
    ),

    # --- RDS Strategies ---
    "RDS-001": RemediationStrategy(
        rule_id="RDS-001",
        action_type="DISABLE_RDS_PUBLIC_ACCESSIBILITY",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Disable public accessibility on RDS database instance '{db_instance_id}'.",
    ),
    "rds-instance-publicly-accessible": RemediationStrategy(
        rule_id="rds-instance-publicly-accessible",
        action_type="DISABLE_RDS_PUBLIC_ACCESSIBILITY",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Disable public accessibility on RDS database instance '{db_instance_id}'.",
    ),
    "RDS-002": RemediationStrategy(
        rule_id="RDS-002",
        action_type="DISABLE_RDS_PUBLIC_ACCESSIBILITY",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Enable KMS storage encryption on RDS database instance '{db_instance_id}'.",
    ),
    "RDS-003": RemediationStrategy(
        rule_id="RDS-003",
        action_type="DISABLE_RDS_PUBLIC_ACCESSIBILITY",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Increase automated backup retention period on RDS database instance '{db_instance_id}'.",
    ),
    "RDS-004": RemediationStrategy(
        rule_id="RDS-004",
        action_type="DISABLE_RDS_PUBLIC_ACCESSIBILITY",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Enable deletion protection on RDS database instance '{db_instance_id}'.",
    ),

    # --- IAM Strategies ---
    "IAM-001": RemediationStrategy(
        rule_id="IAM-001",
        action_type="REVOKE_IAM_ADMIN_PRIVILEGES",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Revoke wildcard actions and attach least-privilege policy on IAM entity '{entity_name}'.",
    ),
    "iam-wildcard-action": RemediationStrategy(
        rule_id="iam-wildcard-action",
        action_type="REVOKE_IAM_ADMIN_PRIVILEGES",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Revoke wildcard actions and attach least-privilege policy on IAM entity '{entity_name}'.",
    ),
    "IAM-002": RemediationStrategy(
        rule_id="IAM-002",
        action_type="REVOKE_IAM_ADMIN_PRIVILEGES",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Revoke wildcard administrative privileges from IAM entity '{entity_name}'.",
    ),
    "iam-admin-privileges": RemediationStrategy(
        rule_id="iam-admin-privileges",
        action_type="REVOKE_IAM_ADMIN_PRIVILEGES",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Revoke wildcard administrative privileges from IAM entity '{entity_name}'.",
    ),
    "IAM-003": RemediationStrategy(
        rule_id="IAM-003",
        action_type="REVOKE_IAM_ADMIN_PRIVILEGES",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Detach AdministratorAccess policy from IAM entity '{entity_name}'.",
    ),
    "iam-role-admin-access": RemediationStrategy(
        rule_id="iam-role-admin-access",
        action_type="REVOKE_IAM_ADMIN_PRIVILEGES",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Detach AdministratorAccess policy from IAM entity '{entity_name}'.",
    ),
    "IAM-004": RemediationStrategy(
        rule_id="IAM-004",
        action_type="REVOKE_IAM_ADMIN_PRIVILEGES",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Revoke direct IAM write permissions from IAM entity '{entity_name}'.",
    ),
    "IAM-005": RemediationStrategy(
        rule_id="IAM-005",
        action_type="REVOKE_IAM_ADMIN_PRIVILEGES",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Attach permissions boundary policy to IAM entity '{entity_name}'.",
    ),
    "IAM-006": RemediationStrategy(
        rule_id="IAM-006",
        action_type="REVOKE_IAM_ADMIN_PRIVILEGES",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Restrict trust policy principal to prevent open wildcard assumption on '{entity_name}'.",
    ),
    "IAM-007": RemediationStrategy(
        rule_id="IAM-007",
        action_type="REVOKE_IAM_ADMIN_PRIVILEGES",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Restrict cross-account trust permissions on IAM entity '{entity_name}'.",
    ),
    "IAM-008": RemediationStrategy(
        rule_id="IAM-008",
        action_type="REVOKE_IAM_ADMIN_PRIVILEGES",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Restrict PassRole permissions on IAM entity '{entity_name}'.",
    ),

    # --- EC2 Strategies ---
    "EC2-001": RemediationStrategy(
        rule_id="EC2-001",
        action_type="ENFORCE_EC2_IMDSV2",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Enforce IMDSv2 and disable IMDSv1 on EC2 instance '{instance_id}'.",
    ),
    "ec2-imdsv1-enabled": RemediationStrategy(
        rule_id="ec2-imdsv1-enabled",
        action_type="ENFORCE_EC2_IMDSV2",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Enforce IMDSv2 and disable IMDSv1 on EC2 instance '{instance_id}'.",
    ),
    "EC2-002": RemediationStrategy(
        rule_id="EC2-002",
        action_type="REVOKE_EC2_PUBLIC_IP",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Disassociate public IP address from EC2 instance '{instance_id}'.",
    ),
    "EC2-003": RemediationStrategy(
        rule_id="EC2-003",
        action_type="ENABLE_EC2_MONITORING",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Enable detailed CloudWatch monitoring on EC2 instance '{instance_id}'.",
    ),
    "EC2-004": RemediationStrategy(
        rule_id="EC2-004",
        action_type="ATTACH_EC2_INSTANCE_PROFILE",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Attach compliant IAM instance profile to EC2 instance '{instance_id}'.",
    ),
    "EC2-005": RemediationStrategy(
        rule_id="EC2-005",
        action_type="ENABLE_EC2_MONITORING",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Enable EBS optimization on EC2 instance '{instance_id}'.",
    ),

    # --- CloudTrail Strategies ---
    "CT-001": RemediationStrategy(
        rule_id="CT-001",
        action_type="ENABLE_CLOUDTRAIL_LOGGING",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Enable multi-region CloudTrail logging for trail '{trail_name}'.",
    ),
    "CT-002": RemediationStrategy(
        rule_id="CT-002",
        action_type="ENABLE_CLOUDTRAIL_LOGGING",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Enable cryptographic log file validation for CloudTrail trail '{trail_name}'.",
    ),
    "CT-003": RemediationStrategy(
        rule_id="CT-003",
        action_type="ENABLE_CLOUDTRAIL_LOGGING",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Configure CloudTrail trail '{trail_name}' as a multi-region trail.",
    ),
    "CT-004": RemediationStrategy(
        rule_id="CT-004",
        action_type="ENABLE_CLOUDTRAIL_LOGGING",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Enable KMS customer-managed encryption on CloudTrail trail '{trail_name}'.",
    ),

    # --- VPC Strategies ---
    "VPC-001": RemediationStrategy(
        rule_id="VPC-001",
        action_type="ENABLE_VPC_FLOW_LOGS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Enable VPC Flow Logs for VPC '{vpc_id}'.",
    ),
    "VPC-002": RemediationStrategy(
        rule_id="VPC-002",
        action_type="ENABLE_VPC_FLOW_LOGS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Restrict default VPC usage and enable security logging for '{vpc_id}'.",
    ),
    "VPC-003": RemediationStrategy(
        rule_id="VPC-003",
        action_type="ENABLE_VPC_FLOW_LOGS",
        safety=RemediationSafety.MEDIUM_RISK,
        description_template="Enable DNS hostnames and VPC security controls for '{vpc_id}'.",
    ),
}


def get_strategy(rule_id: str) -> Optional[RemediationStrategy]:
    """
    Retrieve the explicitly allowlisted strategy for a rule.
    Returns None if the rule has no supported remediation.
    """
    return STRATEGIES.get(rule_id)
