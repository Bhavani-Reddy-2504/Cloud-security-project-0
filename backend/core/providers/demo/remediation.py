"""
CloudGuard — Demo Remediation Provider
"""
from typing import Dict, Any

from core.providers.remediation import RemediationProvider
from core.remediation.models import RemediationAction, RemediationExecutionResult, RemediationVerificationResult

# Internal state tracker for the demo provider to simulate remediations across the execution and verification phases
DEMO_STATE: Dict[str, Any] = {
    "s3_blocks": set(),
    "s3_encryption": set(),
    "s3_versioning": set(),
    "sg_blocks": set(),
    "lambda_blocks": set(),
    "lambda_admin_detach": set(),
    "rds_private": set(),
    "iam_admin_revoked": set(),
    "ec2_imdsv2": set(),
    "ec2_remediated": set(),
    "cloudtrail_enabled": set(),
    "vpc_flow_logs": set(),
}

class DemoRemediationProvider(RemediationProvider):
    """
    Simulates actual remediation against the global demo state.
    Does NOT use AWS credentials.
    """

    @property
    def provider_name(self) -> str:
        return "demo"

    def validate_action(self, action: RemediationAction) -> bool:
        if action.provider != "demo":
            raise ValueError(f"Provider mismatch: expected demo, got {action.provider}")
        
        from core.remediation.state import RemediationSafety
        if action.safety == RemediationSafety.DESTRUCTIVE:
            raise ValueError("DESTRUCTIVE remediation actions are strictly blocked.")

        # Explicit allowlist
        if action.action_type not in [
            "ENABLE_S3_PUBLIC_ACCESS_BLOCK",
            "ENABLE_S3_SERVER_SIDE_ENCRYPTION",
            "ENABLE_S3_VERSIONING",
            "DISABLE_SECURITY_GROUP_INGRESS",
            "REMOVE_LAMBDA_PUBLIC_PERMISSION",
            "DETACH_LAMBDA_ADMIN_ROLE_POLICY",
            "DISABLE_RDS_PUBLIC_ACCESSIBILITY",
            "REVOKE_IAM_ADMIN_PRIVILEGES",
            "ENFORCE_EC2_IMDSV2",
            "REVOKE_EC2_PUBLIC_IP",
            "ENABLE_EC2_MONITORING",
            "ATTACH_EC2_INSTANCE_PROFILE",
            "ENABLE_CLOUDTRAIL_LOGGING",
            "ENABLE_VPC_FLOW_LOGS",
        ]:
            raise ValueError(f"Unsupported action type: {action.action_type}")
            
        # Parameter validation & strict allowlisting
        if action.action_type in [
            "ENABLE_S3_PUBLIC_ACCESS_BLOCK",
            "ENABLE_S3_SERVER_SIDE_ENCRYPTION",
            "ENABLE_S3_VERSIONING",
        ]:
            allowed_params = {"bucket_name"}
            extra = set(action.parameters.keys()) - allowed_params
            if extra:
                raise ValueError(f"Unknown parameters for {action.action_type}: {extra}")
            bucket_name = action.parameters.get("bucket_name")
            if not isinstance(bucket_name, str) or not bucket_name.strip() or len(bucket_name) > 63:
                raise ValueError("Invalid 'bucket_name' parameter: must be a non-empty string <= 63 chars")
        elif action.action_type == "DISABLE_SECURITY_GROUP_INGRESS":
            allowed_params = {"group_id"}
            extra = set(action.parameters.keys()) - allowed_params
            if extra:
                raise ValueError(f"Unknown parameters for DISABLE_SECURITY_GROUP_INGRESS: {extra}")
            group_id = action.parameters.get("group_id")
            if not isinstance(group_id, str) or not group_id.strip():
                raise ValueError("Invalid 'group_id' parameter: must be a non-empty string")
        elif action.action_type in ["REMOVE_LAMBDA_PUBLIC_PERMISSION", "DETACH_LAMBDA_ADMIN_ROLE_POLICY"]:
            allowed_params = {"function_name"}
            extra = set(action.parameters.keys()) - allowed_params
            if extra:
                raise ValueError(f"Unknown parameters for {action.action_type}: {extra}")
            function_name = action.parameters.get("function_name")
            if not isinstance(function_name, str) or not function_name.strip():
                raise ValueError("Invalid 'function_name' parameter: must be a non-empty string")
        elif action.action_type == "DISABLE_RDS_PUBLIC_ACCESSIBILITY":
            allowed_params = {"db_instance_id"}
            extra = set(action.parameters.keys()) - allowed_params
            if extra:
                raise ValueError(f"Unknown parameters for DISABLE_RDS_PUBLIC_ACCESSIBILITY: {extra}")
            db_instance_id = action.parameters.get("db_instance_id")
            if not isinstance(db_instance_id, str) or not db_instance_id.strip():
                raise ValueError("Invalid 'db_instance_id' parameter: must be a non-empty string")
        elif action.action_type == "REVOKE_IAM_ADMIN_PRIVILEGES":
            allowed_params = {"entity_name"}
            extra = set(action.parameters.keys()) - allowed_params
            if extra:
                raise ValueError(f"Unknown parameters for REVOKE_IAM_ADMIN_PRIVILEGES: {extra}")
            entity_name = action.parameters.get("entity_name")
            if not isinstance(entity_name, str) or not entity_name.strip():
                raise ValueError("Invalid 'entity_name' parameter: must be a non-empty string")
        elif action.action_type in [
            "ENFORCE_EC2_IMDSV2",
            "REVOKE_EC2_PUBLIC_IP",
            "ENABLE_EC2_MONITORING",
            "ATTACH_EC2_INSTANCE_PROFILE",
        ]:
            allowed_params = {"instance_id"}
            extra = set(action.parameters.keys()) - allowed_params
            if extra:
                raise ValueError(f"Unknown parameters for {action.action_type}: {extra}")
            instance_id = action.parameters.get("instance_id")
            if not isinstance(instance_id, str) or not instance_id.strip():
                raise ValueError("Invalid 'instance_id' parameter: must be a non-empty string")
        elif action.action_type == "ENABLE_CLOUDTRAIL_LOGGING":
            allowed_params = {"trail_name"}
            extra = set(action.parameters.keys()) - allowed_params
            if extra:
                raise ValueError(f"Unknown parameters for ENABLE_CLOUDTRAIL_LOGGING: {extra}")
            trail_name = action.parameters.get("trail_name")
            if not isinstance(trail_name, str) or not trail_name.strip():
                raise ValueError("Invalid 'trail_name' parameter: must be a non-empty string")
        elif action.action_type == "ENABLE_VPC_FLOW_LOGS":
            allowed_params = {"vpc_id"}
            extra = set(action.parameters.keys()) - allowed_params
            if extra:
                raise ValueError(f"Unknown parameters for ENABLE_VPC_FLOW_LOGS: {extra}")
            vpc_id = action.parameters.get("vpc_id")
            if not isinstance(vpc_id, str) or not vpc_id.strip():
                raise ValueError("Invalid 'vpc_id' parameter: must be a non-empty string")
            
        return True

    def execute_action(self, action: RemediationAction) -> RemediationExecutionResult:
        """
        Actually modifies the in-memory DEMO_STATE.
        """
        try:
            self.validate_action(action)
        except ValueError as e:
            return RemediationExecutionResult(
                action_id=action.action_id,
                success=False,
                error_message=str(e)
            )

        try:
            if action.action_type == "ENABLE_S3_PUBLIC_ACCESS_BLOCK":
                DEMO_STATE["s3_blocks"].add(action.parameters["bucket_name"])
            elif action.action_type == "ENABLE_S3_SERVER_SIDE_ENCRYPTION":
                DEMO_STATE["s3_encryption"].add(action.parameters["bucket_name"])
            elif action.action_type == "ENABLE_S3_VERSIONING":
                DEMO_STATE["s3_versioning"].add(action.parameters["bucket_name"])
            elif action.action_type == "DISABLE_SECURITY_GROUP_INGRESS":
                DEMO_STATE["sg_blocks"].add(action.parameters["group_id"])
            elif action.action_type == "REMOVE_LAMBDA_PUBLIC_PERMISSION":
                DEMO_STATE["lambda_blocks"].add(action.parameters["function_name"])
            elif action.action_type == "DETACH_LAMBDA_ADMIN_ROLE_POLICY":
                DEMO_STATE["lambda_admin_detach"].add(action.parameters["function_name"])
            elif action.action_type == "DISABLE_RDS_PUBLIC_ACCESSIBILITY":
                DEMO_STATE["rds_private"].add(action.parameters["db_instance_id"])
            elif action.action_type == "REVOKE_IAM_ADMIN_PRIVILEGES":
                DEMO_STATE["iam_admin_revoked"].add(action.parameters["entity_name"])
            elif action.action_type == "ENFORCE_EC2_IMDSV2":
                DEMO_STATE["ec2_imdsv2"].add(action.parameters["instance_id"])
            elif action.action_type in ["REVOKE_EC2_PUBLIC_IP", "ENABLE_EC2_MONITORING", "ATTACH_EC2_INSTANCE_PROFILE"]:
                DEMO_STATE["ec2_remediated"].add(action.parameters["instance_id"])
            elif action.action_type == "ENABLE_CLOUDTRAIL_LOGGING":
                DEMO_STATE["cloudtrail_enabled"].add(action.parameters["trail_name"])
            elif action.action_type == "ENABLE_VPC_FLOW_LOGS":
                DEMO_STATE["vpc_flow_logs"].add(action.parameters["vpc_id"])

            return RemediationExecutionResult(
                action_id=action.action_id,
                success=True,
                safe_details={"modified_resource": action.resource_identifier}
            )
        except Exception as e:
            return RemediationExecutionResult(
                action_id=action.action_id,
                success=False,
                error_message=str(e)
            )

    def verify_action(self, action: RemediationAction) -> RemediationVerificationResult:
        """
        Independently verify state after modification.
        """
        if action.action_type == "ENABLE_S3_PUBLIC_ACCESS_BLOCK":
            bucket_name = action.parameters.get("bucket_name")
            if bucket_name in DEMO_STATE["s3_blocks"]:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=True,
                    details="Public Access Block is fully enabled."
                )
            else:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=False,
                    details="Public Access Block is missing or incomplete."
                )

        elif action.action_type == "ENABLE_S3_SERVER_SIDE_ENCRYPTION":
            bucket_name = action.parameters.get("bucket_name")
            if bucket_name in DEMO_STATE["s3_encryption"]:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=True,
                    details="Default AES-256 server-side encryption is fully enabled."
                )
            else:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=False,
                    details="Server-side encryption is missing or incomplete."
                )

        elif action.action_type == "ENABLE_S3_VERSIONING":
            bucket_name = action.parameters.get("bucket_name")
            if bucket_name in DEMO_STATE["s3_versioning"]:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=True,
                    details="Bucket object versioning is enabled."
                )
            else:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=False,
                    details="Bucket object versioning is disabled."
                )
            
        elif action.action_type == "DISABLE_SECURITY_GROUP_INGRESS":
            group_id = action.parameters.get("group_id")
            if group_id in DEMO_STATE["sg_blocks"]:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=True,
                    details="Security Group no longer allows wide-open ingress."
                )
            else:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=False,
                    details="Security Group still allows wide-open ingress."
                )

        elif action.action_type == "REMOVE_LAMBDA_PUBLIC_PERMISSION":
            function_name = action.parameters.get("function_name")
            if function_name in DEMO_STATE["lambda_blocks"]:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=True,
                    details="Lambda public resource policy has been successfully revoked."
                )
            else:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=False,
                    details="Lambda function still permits public invocation."
                )

        elif action.action_type == "DETACH_LAMBDA_ADMIN_ROLE_POLICY":
            function_name = action.parameters.get("function_name")
            if function_name in DEMO_STATE["lambda_admin_detach"]:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=True,
                    details="AdministratorAccess policy detached from Lambda execution role."
                )
            else:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=False,
                    details="Lambda execution role still contains admin permissions."
                )

        elif action.action_type == "DISABLE_RDS_PUBLIC_ACCESSIBILITY":
            db_instance_id = action.parameters.get("db_instance_id")
            if db_instance_id in DEMO_STATE["rds_private"]:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=True,
                    details="RDS database instance is no longer publicly accessible."
                )
            else:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=False,
                    details="RDS database instance remains publicly accessible."
                )

        elif action.action_type == "REVOKE_IAM_ADMIN_PRIVILEGES":
            entity_name = action.parameters.get("entity_name")
            if entity_name in DEMO_STATE["iam_admin_revoked"]:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=True,
                    details="AdministratorAccess policy successfully revoked."
                )
            else:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=False,
                    details="IAM entity still retains admin privileges."
                )

        elif action.action_type == "ENFORCE_EC2_IMDSV2":
            instance_id = action.parameters.get("instance_id")
            if instance_id in DEMO_STATE["ec2_imdsv2"]:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=True,
                    details="EC2 IMDSv2 is enforced on instance."
                )
            else:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=False,
                    details="EC2 instance still allows IMDSv1."
                )

        elif action.action_type in ["REVOKE_EC2_PUBLIC_IP", "ENABLE_EC2_MONITORING", "ATTACH_EC2_INSTANCE_PROFILE"]:
            instance_id = action.parameters.get("instance_id")
            if instance_id in DEMO_STATE["ec2_remediated"]:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=True,
                    details="EC2 security configuration successfully remediated."
                )
            else:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=False,
                    details="EC2 instance configuration remains non-compliant."
                )

        elif action.action_type == "ENABLE_CLOUDTRAIL_LOGGING":
            trail_name = action.parameters.get("trail_name")
            if trail_name in DEMO_STATE["cloudtrail_enabled"]:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=True,
                    details="CloudTrail logging and validation are active."
                )
            else:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=False,
                    details="CloudTrail logging is not active."
                )

        elif action.action_type == "ENABLE_VPC_FLOW_LOGS":
            vpc_id = action.parameters.get("vpc_id")
            if vpc_id in DEMO_STATE["vpc_flow_logs"]:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=True,
                    details="VPC Flow Logs are successfully enabled."
                )
            else:
                return RemediationVerificationResult(
                    remediation_id="",
                    is_fixed=False,
                    details="VPC Flow Logs remain unconfigured."
                )

        return RemediationVerificationResult(
            remediation_id="",
            is_fixed=False,
            details="Unsupported action type for verification."
        )
