// @decompiled-from FaultTriage.flow sha256:ea568a0e297212267167588b27ddd0cfd7ed76d5c2b02247a540c8abf63cd01e scripts=function lacked=uipath.connector.uipath-typesafe-typesafe.evaluate-system-one- fetch
import { connector, dataFabricRead, delay, flow, hitl, http, input, js, manual, onEvent, out, script, subflow, types, type FlowVars } from "@uipath/maestro-builder-sdk";

const decisionV1_4Definition = {
  "nodeType": "core.logic.decision",
  "version": "1.4",
  "category": "control-flow",
  "description": "Branch on a true or false condition",
  "tags": [
    "control-flow",
    "if",
    "loop",
    "switch"
  ],
  "sortOrder": 61,
  "display": {
    "label": "Decision",
    "icon": "trending-up-down"
  },
  "handleConfiguration": [
    {
      "position": "left",
      "handles": [
        {
          "id": "input",
          "type": "target",
          "handleType": "input"
        }
      ],
      "visible": true
    },
    {
      "position": "right",
      "handles": [
        {
          "id": "true",
          "type": "source",
          "handleType": "output",
          "label": "{inputs.trueLabel}"
        },
        {
          "id": "false",
          "type": "source",
          "handleType": "output",
          "label": "{inputs.falseLabel}"
        }
      ],
      "visible": true
    }
  ],
  "debug": {
    "runtime": "clientScript"
  },
  "model": {
    "type": "bpmn:InclusiveGateway"
  },
  "inputDefinition": {
    "type": "object",
    "properties": {
      "expression": {
        "type": "string",
        "minLength": 1,
        "errorMessage": "Add a condition"
      },
      "trueLabel": {
        "type": "string"
      },
      "falseLabel": {
        "type": "string"
      }
    },
    "required": [
      "expression"
    ]
  },
  "outputDefinition": {},
  "inputDefaults": {
    "trueLabel": "True",
    "falseLabel": "False"
  },
  "form": {
    "id": "decision-properties",
    "title": "Decision configuration",
    "sections": [
      {
        "id": "condition",
        "title": "Condition",
        "fields": [
          {
            "name": "inputs.expression",
            "type": "custom",
            "component": "code-editor",
            "componentProps": {
              "singleLine": true,
              "mode": "expression",
              "toggleable": false,
              "language": "javascript",
              "returnType": "boolean",
              "validationMode": "expression",
              "showVariableButton": true,
              "placeholder": "$vars.httpRequest1.output.statusCode >= 200 && $vars.httpRequest1.output.statusCode < 300"
            },
            "label": "Condition",
            "description": "The condition must be a JavaScript expression that evaluates to true or false."
          },
          {
            "name": "inputs.trueLabel",
            "type": "text",
            "label": "True branch label",
            "description": "This label appears on the true branch."
          },
          {
            "name": "inputs.falseLabel",
            "type": "text",
            "label": "False branch label",
            "description": "This label appears on the false branch."
          }
        ]
      }
    ]
  }
};

const v2V2_7Definition = {
  "nodeType": "core.action.http.v2",
  "version": "2.7",
  "category": "connector",
  "description": "HTTP request with managed authentication",
  "tags": [
    "connector",
    "http",
    "api",
    "rest",
    "request"
  ],
  "sortOrder": 21,
  "supportsErrorHandling": true,
  "display": {
    "label": "HTTP Request",
    "icon": "https://staging.uipath.com/elements_/scaleunit_/4a9b6040-645f-4006-a000-829794b794d4/v3/element/elements/uipath-uipath-http/image"
  },
  "handleConfiguration": [
    {
      "position": "left",
      "handles": [
        {
          "id": "input",
          "type": "target",
          "handleType": "input",
          "label": ""
        }
      ]
    },
    {
      "position": "right",
      "handles": [
        {
          "id": "branch-{item.id}",
          "type": "source",
          "handleType": "output",
          "label": "{item.name}",
          "repeat": "inputs.branches"
        },
        {
          "id": "default",
          "type": "source",
          "handleType": "output",
          "label": "{inputs.defaultBranch.label}",
          "visible": "{inputs.branches.length === 0 || inputs.defaultBranch.enabled !== false}"
        },
        {
          "id": "error",
          "label": "Error",
          "type": "source",
          "handleType": "output",
          "visible": "{inputs.errorHandlingEnabled}",
          "constraints": {
            "maxConnections": 1
          }
        }
      ],
      "visible": true
    },
    {
      "position": "top",
      "customPositionAndOffsets": {
        "right": 36,
        "width": 22
      },
      "handles": [
        {
          "id": "timeout",
          "label": "Timeout",
          "type": "source",
          "handleType": "output",
          "visible": "{inputs.timeLimitEnabled}",
          "labelVisibility": "hover"
        }
      ],
      "visible": true
    }
  ],
  "debug": {
    "runtime": "bpmnEngine"
  },
  "model": {
    "type": "bpmn:ServiceTask",
    "serviceType": "Intsvc.UnifiedHttpRequest",
    "context": [
      {
        "name": "connectorKey",
        "type": "string",
        "value": "uipath-uipath-http"
      },
      {
        "name": "objectName",
        "type": "string",
        "value": "http-request"
      },
      {
        "name": "connection",
        "type": "string",
        "value": "<bindings.uipath-uipath-http connection>"
      },
      {
        "name": "folderKey",
        "type": "string",
        "value": "<bindings.FolderKey>"
      },
      {
        "name": "activityConfigurationVersion",
        "type": "string",
        "value": "v1"
      },
      {
        "name": "metadata",
        "body": {
          "telemetryData": {
            "connectorKey": "uipath-uipath-http",
            "connectorName": "HTTP Request"
          },
          "inputMetadata": {},
          "errorState": {
            "hasError": true
          }
        },
        "type": "json"
      }
    ],
    "expansion": {
      "processLevelVariables": [
        {
          "id": "{nodeId}.output",
          "name": "output",
          "type": "jsonSchema",
          "elementId": "{nodeId}",
          "custom": true
        },
        {
          "condition": "hasEdgeFromHandle('error')",
          "id": "{nodeId}.error",
          "name": "error",
          "type": "jsonSchema",
          "elementId": "{nodeId}",
          "custom": true
        }
      ],
      "nodes": [
        {
          "id": "{nodeId}",
          "type": "bpmn:SubProcess",
          "replaceOriginal": true,
          "data": {
            "label": "{node.data.label}",
            "isExpanded": true,
            "model": {
              "serviceType": "BPMN.Variables",
              "subprocessVariables": {
                "inputOutputs": [
                  {
                    "id": "response",
                    "name": "response",
                    "type": "jsonSchema",
                    "variableType": "inputOutput"
                  },
                  {
                    "id": "error",
                    "name": "error",
                    "type": "jsonSchema",
                    "variableType": "inputOutput"
                  }
                ]
              },
              "outputs": [
                {
                  "name": "output",
                  "type": "jsonSchema",
                  "source": "=vars.response",
                  "var": "{nodeId}.output",
                  "custom": true
                },
                {
                  "name": "error",
                  "type": "jsonSchema",
                  "source": "=vars.error",
                  "var": "{nodeId}.error",
                  "custom": true
                }
              ]
            }
          },
          "nodes": [
            {
              "id": "_Implicit_StartEvent_{nodeId}",
              "type": "bpmn:StartEvent",
              "parentId": "{nodeId}",
              "position": {
                "x": 0,
                "y": 0
              },
              "data": {
                "label": "HTTP Request Start"
              }
            },
            {
              "id": "_Implicit_HttpTask_{nodeId}",
              "type": "bpmn:SendTask",
              "parentId": "{nodeId}",
              "position": {
                "x": 0,
                "y": 0
              },
              "propagate": {
                "detail": true,
                "retry": true
              },
              "data": {
                "label": "{node.data.label}",
                "model": {
                  "serviceType": "Intsvc.UnifiedHttpRequest",
                  "context": [
                    {
                      "name": "connectorKey",
                      "type": "string",
                      "value": "uipath-uipath-http"
                    },
                    {
                      "name": "objectName",
                      "type": "string",
                      "value": "http-request"
                    },
                    {
                      "name": "connection",
                      "type": "string",
                      "value": "<bindings.uipath-uipath-http connection>"
                    },
                    {
                      "name": "folderKey",
                      "type": "string",
                      "value": "<bindings.FolderKey>"
                    },
                    {
                      "name": "activityConfigurationVersion",
                      "type": "string",
                      "value": "v1"
                    },
                    {
                      "name": "metadata",
                      "body": {
                        "telemetryData": {
                          "connectorKey": "uipath-uipath-http",
                          "connectorName": "HTTP Request"
                        },
                        "inputMetadata": {},
                        "errorState": {
                          "hasError": true
                        }
                      },
                      "type": "json"
                    }
                  ],
                  "outputs": [
                    {
                      "name": "response",
                      "type": "json",
                      "source": "=response",
                      "var": "response",
                      "internal": true
                    }
                  ]
                }
              }
            },
            {
              "id": "_Implicit_Gateway_{nodeId}",
              "type": "bpmn:ExclusiveGateway",
              "parentId": "{nodeId}",
              "position": {
                "x": 0,
                "y": 0
              },
              "condition": "node.data.inputs.branches.length > 0",
              "data": {
                "label": "Response branch",
                "defaultFlowId": "_Implicit_Edge__Implicit_Gateway_{nodeId}__Implicit_EndEvent_Default_{nodeId}"
              }
            },
            {
              "forEach": "node.data.inputs.branches",
              "id": "_Implicit_EndEvent_{branchName}_{nodeId}",
              "type": "bpmn:EndEvent",
              "parentId": "{nodeId}",
              "position": {
                "x": 0,
                "y": 0
              },
              "data": {
                "label": "{branch.name}"
              }
            },
            {
              "id": "_Implicit_EndEvent_Default_{nodeId}",
              "type": "bpmn:EndEvent",
              "parentId": "{nodeId}",
              "position": {
                "x": 0,
                "y": 0
              },
              "data": {
                "label": "{defaultBranchLabel}"
              }
            },
            {
              "condition": "hasEdgeFromHandle('error')",
              "id": "_Implicit_EndEvent_Failure_{nodeId}",
              "type": "bpmn:EndEvent",
              "parentId": "{nodeId}",
              "position": {
                "x": 0,
                "y": 0
              },
              "data": {
                "label": "Failure",
                "model": {
                  "serviceType": "BPMN.Variables",
                  "outputs": [
                    {
                      "name": "error",
                      "type": "boolean",
                      "source": "=true",
                      "var": "error",
                      "internal": true
                    }
                  ]
                }
              }
            },
            {
              "condition": "hasEdgeFromHandle('error')",
              "id": "_Implicit_BoundaryError_{nodeId}",
              "type": "bpmn:BoundaryEvent",
              "parentId": "{nodeId}",
              "position": {
                "x": 0,
                "y": 0
              },
              "data": {
                "label": "Error",
                "cancelActivity": false,
                "attachedToId": "_Implicit_HttpTask_{nodeId}",
                "eventDefinition": {
                  "type": "bpmn:ErrorEventDefinition",
                  "id": "_Implicit_BoundaryError_{nodeId}_Error"
                },
                "model": {
                  "outputs": [
                    {
                      "name": "Error",
                      "type": "jsonSchema",
                      "source": "=Error",
                      "var": "response",
                      "internal": true
                    }
                  ]
                }
              }
            }
          ],
          "edges": [
            {
              "id": "_Implicit_Edge__Implicit_StartEvent_{nodeId}__Implicit_HttpTask_{nodeId}",
              "source": "_Implicit_StartEvent_{nodeId}",
              "target": "_Implicit_HttpTask_{nodeId}",
              "type": "bpmn:SequenceFlow",
              "data": {}
            },
            {
              "condition": "node.data.inputs.branches.length === 0",
              "id": "_Implicit_Edge__Implicit_HttpTask_{nodeId}__Implicit_EndEvent_Default_{nodeId}",
              "source": "_Implicit_HttpTask_{nodeId}",
              "target": "_Implicit_EndEvent_Default_{nodeId}",
              "type": "bpmn:SequenceFlow",
              "data": {}
            },
            {
              "condition": "node.data.inputs.branches.length > 0",
              "id": "_Implicit_Edge__Implicit_HttpTask_{nodeId}__Implicit_Gateway_{nodeId}",
              "source": "_Implicit_HttpTask_{nodeId}",
              "target": "_Implicit_Gateway_{nodeId}",
              "type": "bpmn:SequenceFlow",
              "data": {}
            },
            {
              "forEach": "node.data.inputs.branches",
              "condition": "node.data.inputs.branches.length > 0",
              "id": "_Implicit_Edge__Implicit_Gateway_{nodeId}__Implicit_EndEvent_{branchName}_{nodeId}",
              "source": "_Implicit_Gateway_{nodeId}",
              "target": "_Implicit_EndEvent_{branchName}_{nodeId}",
              "type": "bpmn:SequenceFlow",
              "data": {
                "conditionExpression": "{branch.conditionExpression}",
                "label": "{branch.name}"
              }
            },
            {
              "condition": "node.data.inputs.branches.length > 0",
              "id": "_Implicit_Edge__Implicit_Gateway_{nodeId}__Implicit_EndEvent_Default_{nodeId}",
              "source": "_Implicit_Gateway_{nodeId}",
              "target": "_Implicit_EndEvent_Default_{nodeId}",
              "type": "bpmn:SequenceFlow",
              "data": {
                "label": "{defaultBranchLabel}"
              }
            },
            {
              "condition": "hasEdgeFromHandle('error')",
              "id": "_Implicit_Edge__Implicit_BoundaryError_{nodeId}__Implicit_EndEvent_Failure_{nodeId}",
              "source": "_Implicit_BoundaryError_{nodeId}",
              "target": "_Implicit_EndEvent_Failure_{nodeId}",
              "type": "bpmn:SequenceFlow",
              "data": {}
            }
          ]
        },
        {
          "id": "_Implicit_PostSubprocessGateway_{nodeId}",
          "type": "bpmn:ExclusiveGateway",
          "condition": "(node.data.inputs.branches.length > 0 || hasEdgeFromHandle('error')) && originalEdges.length > 0",
          "parentId": null,
          "position": {
            "x": 0,
            "y": 0
          },
          "data": {
            "label": "Post-Subprocess Branch"
          }
        }
      ],
      "edges": [
        {
          "condition": "(node.data.inputs.branches.length > 0 || hasEdgeFromHandle('error')) && originalEdges.length > 0",
          "id": "_Implicit_Edge_{nodeId}__Implicit_PostSubprocessGateway_{nodeId}",
          "source": "{nodeId}",
          "target": "_Implicit_PostSubprocessGateway_{nodeId}",
          "type": "bpmn:SequenceFlow",
          "data": {}
        },
        {
          "forEach": "node.data.inputs.branches",
          "condition": "node.data.inputs.branches.length > 0",
          "matchOriginalEdgeByHandle": "branch-{branch.id}",
          "preserveEdgeId": true,
          "source": "_Implicit_PostSubprocessGateway_{nodeId}",
          "type": "bpmn:SequenceFlow",
          "data": {
            "conditionExpression": "{branch.conditionExpression}",
            "label": "{branch.name}"
          }
        },
        {
          "condition": "node.data.inputs.branches.length > 0 || hasEdgeFromHandle('error')",
          "matchOriginalEdgeByHandle": "default",
          "preserveEdgeId": true,
          "source": "_Implicit_PostSubprocessGateway_{nodeId}",
          "type": "bpmn:SequenceFlow",
          "data": {
            "label": "{defaultBranchLabel}"
          }
        },
        {
          "condition": "hasEdgeFromHandle('error')",
          "matchOriginalEdgeByHandle": "error",
          "preserveEdgeId": true,
          "source": "_Implicit_PostSubprocessGateway_{nodeId}",
          "type": "bpmn:SequenceFlow",
          "data": {
            "conditionExpression": "=js:vars.{nodeId}.error || vars.{nodeId}.output?.statusCode >= 400",
            "label": "Error"
          }
        },
        {
          "condition": "node.data.inputs.branches.length === 0 && !hasEdgeFromHandle('error')",
          "matchOriginalEdgeByHandle": "default",
          "preserveEdgeId": true,
          "source": "{nodeId}",
          "type": "bpmn:SequenceFlow"
        }
      ]
    }
  },
  "inputDefinition": {
    "type": "object",
    "properties": {
      "branches": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "id": {
              "type": "string"
            },
            "name": {
              "type": "string"
            },
            "conditionExpression": {
              "type": "string"
            }
          }
        }
      },
      "defaultBranch": {
        "type": "object",
        "properties": {
          "enabled": {
            "type": "boolean"
          },
          "label": {
            "type": "string"
          }
        }
      }
    }
  },
  "inputDefaults": {
    "branches": [],
    "defaultBranch": {
      "enabled": true,
      "label": ""
    }
  },
  "outputDefinition": {
    "output": {
      "type": "object",
      "description": "HTTP response object",
      "source": "=response",
      "var": "output",
      "schema": {
        "type": "object",
        "properties": {
          "code": {
            "type": "integer",
            "description": "HTTP status code"
          },
          "headers": {
            "type": "object",
            "description": "Response headers"
          },
          "body": {
            "description": "Response body"
          }
        }
      }
    },
    "error": {
      "type": "object",
      "description": "Error information if the node fails",
      "source": "=Error",
      "var": "error",
      "schema": {
        "$schema": "http://json-schema.org/draft-07/schema#",
        "type": "object",
        "required": [
          "code",
          "message",
          "detail",
          "category",
          "status"
        ],
        "properties": {
          "code": {
            "type": "string",
            "description": "Error code as a string"
          },
          "message": {
            "type": "string",
            "description": "High-level error message"
          },
          "detail": {
            "type": "string",
            "description": "Detailed error description"
          },
          "category": {
            "type": "string",
            "description": "Error category"
          },
          "status": {
            "type": "integer",
            "description": "HTTP status code"
          }
        },
        "additionalProperties": false
      }
    }
  },
  "form": {
    "id": "http-v2-properties",
    "title": "HTTP Request",
    "metadata": {
      "propertyPanel": {
        "tabs": [
          {
            "id": "branching",
            "title": "Branching"
          }
        ],
        "sectionTabs": {
          "branches": "branching"
        }
      }
    },
    "sections": [
      {
        "id": "http-config",
        "title": "Configuration",
        "collapsible": true,
        "defaultExpanded": true,
        "fields": [
          {
            "name": "inputs.dapHttpToolbar",
            "type": "custom",
            "component": "dap-http-toolbar",
            "label": ""
          },
          {
            "label": "",
            "name": "inputs.detail",
            "type": "custom",
            "component": "dap-config",
            "componentProps": {
              "connectorDetail": {
                "isAppActivity": false,
                "packageId": 196648,
                "svgIconUrl": "icons/0dad78c9d04c245b126d8edb4c451aa8a0d395d34731cf5702441f6284c70ccc.svg",
                "displayName": "HTTP Request",
                "assemblyQualifiedName": "UiPath.IntegrationService.Activities.Runtime.Activities.ConnectorActivity, UiPath.IntegrationService.Activities.Runtime, Version=1.22.0.0, Culture=neutral, PublicKeyToken=null",
                "description": "Use HTTP requests to interact with APIs via the selected connector and connection configuration.",
                "category": "",
                "activityColor": "#E56D5C",
                "configuration": "{\"connectorKey\":\"uipath-uipath-http\",\"objectName\":\"http-request\",\"httpMethod\":\"POST\",\"activityType\":\"Curated\",\"version\":\"1.0.0\"}",
                "uiPathActivityTypeId": "5c4cc855-b42a-37e6-b910-de8588998fce",
                "isExperimental": false,
                "helpUrlTemplate": "https://docs.uipath.com/{0}/activities/other/latest/integration-service/uipath-uipath-http-HTTP-Request",
                "isEnabled": true,
                "targetPlatform": "CrossPlatform",
                "isAdvanced": false,
                "isRestricted": false,
                "tags": [
                  ""
                ]
              },
              "fixedValueEditors": {
                "body": "json"
              }
            }
          }
        ]
      },
      {
        "id": "branches",
        "title": "Branches",
        "collapsible": true,
        "defaultExpanded": false,
        "fields": [
          {
            "name": "inputs.branches",
            "type": "custom",
            "component": "http-branch-editor",
            "label": "Response branches",
            "description": "Define conditional branches based on response status or properties",
            "componentProps": {
              "expressionValidationFields": [
                {
                  "subPath": "conditionExpression",
                  "validationMode": "expression",
                  "expectedType": "boolean"
                }
              ],
              "defaultBranchRow": true
            }
          }
        ]
      }
    ]
  }
};

const evaluateSystemOneV1_0_0Definition = {
  "nodeType": "uipath.connector.uipath-typesafe-typesafe.evaluate-system-one-",
  "version": "1.0.0",
  "category": "connector.276065",
  "tags": [
    "connector",
    "activity"
  ],
  "sortOrder": 520,
  "supportsErrorHandling": true,
  "description": "TypeSafe Jev (System One): evaluate any mix of Choice, Score and Noul questions against one state in a single round trip. Answers come back keyed by your question ids.",
  "display": {
    "label": "Evaluate (System One)",
    "description": "TypeSafe Jev (System One): evaluate any mix of Choice, Score and Noul questions against one state in a single round trip. Answers come back keyed by your question ids.",
    "icon": "https://staging.uipath.com/20ea6786-a090-4701-b387-8586358a2e7e/studio_/typecache/icons/9a5966e6eba43a66878f07db35385f0a62cef04a25a28313d60119a03125b468.svg",
    "sourceDisplayName": "TypeSafe"
  },
  "handleConfiguration": [
    {
      "position": "left",
      "handles": [
        {
          "id": "input",
          "type": "target",
          "handleType": "input",
          "label": ""
        }
      ]
    },
    {
      "position": "right",
      "handles": [
        {
          "id": "output",
          "type": "source",
          "handleType": "output",
          "label": ""
        },
        {
          "id": "error",
          "label": "Error",
          "type": "source",
          "handleType": "output",
          "visible": "{inputs.errorHandlingEnabled}",
          "constraints": {
            "maxConnections": 1
          }
        }
      ]
    },
    {
      "position": "top",
      "customPositionAndOffsets": {
        "right": 36,
        "width": 22
      },
      "handles": [
        {
          "id": "timeout",
          "label": "Timeout",
          "type": "source",
          "handleType": "output",
          "visible": "{inputs.timeLimitEnabled}",
          "labelVisibility": "hover"
        }
      ],
      "visible": true
    }
  ],
  "model": {
    "type": "bpmn:SendTask",
    "serviceType": "Intsvc.ActivityExecution",
    "bindings": {
      "resource": "connection",
      "resourceKey": "",
      "values": [
        {
          "name": "uipath-typesafe-typesafe connection",
          "propertyAttribute": "ConnectionId"
        },
        {
          "name": "FolderKey",
          "propertyAttribute": "FolderKey"
        }
      ]
    },
    "context": [
      {
        "name": "connectorKey",
        "type": "string",
        "value": "uipath-typesafe-typesafe"
      },
      {
        "name": "operation",
        "type": "string"
      },
      {
        "name": "objectName",
        "value": "systemone",
        "type": "string"
      },
      {
        "name": "method",
        "type": "string",
        "value": "POST"
      },
      {
        "name": "connection",
        "type": "string",
        "value": "<bindings.uipath-typesafe-typesafe connection>"
      },
      {
        "name": "folderKey",
        "type": "string",
        "value": "<bindings.FolderKey>"
      },
      {
        "name": "activityConfigurationVersion",
        "type": "string",
        "value": "v1"
      },
      {
        "name": "metadata",
        "body": {
          "telemetryData": {
            "connectorKey": "uipath-typesafe-typesafe",
            "connectorName": "Evaluate (System One)"
          },
          "inputMetadata": {},
          "errorState": {
            "hasError": true
          }
        },
        "type": "json"
      }
    ]
  },
  "form": {
    "id": "connector-properties",
    "title": "Connector configuration",
    "sections": [
      {
        "id": "connector",
        "title": "Connector",
        "collapsible": true,
        "defaultExpanded": true,
        "fields": [
          {
            "label": "",
            "name": "inputs.detail",
            "type": "custom",
            "component": "dap-config",
            "componentProps": {
              "connectorDetail": {
                "isAppActivity": false,
                "packageId": "276065",
                "svgIconUrl": "icons/9a5966e6eba43a66878f07db35385f0a62cef04a25a28313d60119a03125b468.svg",
                "displayName": "Evaluate (System One)",
                "assemblyQualifiedName": "UiPath.IntegrationService.Activities.Runtime.Activities.ConnectorActivity, UiPath.IntegrationService.Activities.Runtime, Version=1.37.0.0, Culture=neutral, PublicKeyToken=null",
                "description": "TypeSafe Jev (System One): evaluate any mix of Choice, Score and Noul questions against one state in a single round trip. Answers come back keyed by your question ids.",
                "category": "",
                "activityColor": "#6B7882",
                "configuration": "{\"connectorKey\":\"uipath-typesafe-typesafe\",\"objectName\":\"systemone\",\"httpMethod\":\"POST\",\"activityType\":\"Curated\",\"version\":\"1.0.0\",\"supportsStreaming\":false,\"subType\":\"standard\"}",
                "uiPathActivityTypeId": "ec5b461f-9c05-3df5-bcd4-c3af1c39cca3",
                "isExperimental": true,
                "helpUrlTemplate": "https://docs.uipath.com/{0}/activities/other/latest/integration-service/uipath-typesafe-typesafe-Evaluate-(-System-One-)",
                "isEnabled": true,
                "targetPlatform": "CrossPlatform",
                "isAdvanced": false,
                "isRestricted": false,
                "hasWpfOnlyDesigner": false,
                "tags": [
                  ""
                ]
              }
            }
          }
        ]
      }
    ]
  },
  "inputDefinition": {},
  "inputDefaults": {},
  "outputDefinition": {
    "output": {
      "type": "object",
      "description": "The return value of the connector.",
      "source": "=result.response",
      "var": "output"
    },
    "error": {
      "type": "object",
      "description": "Error information if the node fails",
      "source": "=Error",
      "var": "error",
      "schema": {
        "$schema": "http://json-schema.org/draft-07/schema#",
        "type": "object",
        "required": [
          "code",
          "message",
          "detail",
          "category",
          "status"
        ],
        "properties": {
          "code": {
            "type": "string",
            "description": "Error code as a string"
          },
          "message": {
            "type": "string",
            "description": "High-level error message"
          },
          "detail": {
            "type": "string",
            "description": "Detailed error description"
          },
          "category": {
            "type": "string",
            "description": "Error category"
          },
          "status": {
            "type": "integer",
            "description": "HTTP status code"
          }
        },
        "additionalProperties": false
      }
    }
  },
  "debug": {
    "runtime": "bpmnEngine"
  },
  "runtimeConstraints": {
    "include": [
      "maestro",
      "api-function"
    ]
  }
};

const switchV1_4Definition = {
  "nodeType": "core.logic.switch",
  "version": "1.4",
  "category": "control-flow",
  "description": "Route to one or more branches by condition",
  "tags": [
    "control-flow",
    "switch",
    "case",
    "when"
  ],
  "sortOrder": 62,
  "display": {
    "label": "Switch",
    "icon": "between-horizontal-start"
  },
  "handleConfiguration": [
    {
      "position": "left",
      "handles": [
        {
          "id": "input",
          "type": "target",
          "handleType": "input"
        }
      ],
      "visible": true
    },
    {
      "position": "right",
      "handles": [
        {
          "id": "case-{item.id}",
          "type": "source",
          "handleType": "output",
          "label": "{item.label || 'Case ' + (index + 1)}",
          "repeat": "inputs.cases"
        },
        {
          "id": "default",
          "type": "source",
          "handleType": "output",
          "label": "{inputs.defaultBranch.label}",
          "visible": "{inputs.cases.length === 0 || inputs.defaultBranch.enabled !== false}"
        }
      ],
      "visible": true
    }
  ],
  "debug": {
    "runtime": "clientScript"
  },
  "model": {
    "type": "bpmn:ExclusiveGateway"
  },
  "inputDefinition": {
    "type": "object",
    "properties": {
      "cases": {
        "type": "array",
        "minItems": 1,
        "errorMessage": "At least one case is required",
        "items": {
          "type": "object",
          "properties": {
            "id": {
              "type": "string"
            },
            "label": {
              "type": "string"
            },
            "expression": {
              "type": "string",
              "minLength": 1,
              "errorMessage": "Add a condition"
            }
          },
          "required": [
            "expression"
          ]
        }
      },
      "defaultBranch": {
        "type": "object",
        "properties": {
          "enabled": {
            "type": "boolean"
          },
          "label": {
            "type": "string"
          }
        }
      },
      "matchAllCases": {
        "type": "boolean"
      }
    },
    "required": [
      "cases"
    ]
  },
  "outputDefinition": {},
  "inputDefaults": {
    "cases": [
      {
        "id": "default-1",
        "label": "Case 1",
        "expression": ""
      },
      {
        "id": "default-2",
        "label": "Case 2",
        "expression": ""
      }
    ],
    "defaultBranch": {
      "enabled": true,
      "label": "Default"
    },
    "matchAllCases": false
  },
  "form": {
    "id": "switch-properties",
    "title": "Switch configuration",
    "sections": [
      {
        "id": "cases",
        "title": "Cases",
        "description": "Cases are evaluated in order.",
        "collapsible": true,
        "defaultExpanded": true,
        "fields": [
          {
            "name": "inputs.cases",
            "type": "custom",
            "label": "Switch cases",
            "component": "case-list-editor",
            "componentProps": {
              "defaultBranchRow": true,
              "minCases": 1,
              "maxCases": 10,
              "expressionPlaceholder": "$vars.httpRequest1.output.statusCode >= 200 && $vars.httpRequest1.output.statusCode < 300",
              "expressionValidationFields": [
                {
                  "subPath": "expression",
                  "validationMode": "expression",
                  "expectedType": "boolean"
                }
              ]
            }
          },
          {
            "name": "inputs.matchAllCases",
            "type": "switch",
            "label": "Match all cases",
            "description": "The flow continues down every case whose condition is true, not only the first.",
            "defaultValue": false
          }
        ]
      }
    ]
  },
  "runtimeConstraints": {
    "exclude": [
      "api-function"
    ]
  }
};

const quickFormV1_9Definition = {
  "nodeType": "uipath.human-in-the-loop.quick-form",
  "version": "1.9",
  "category": "human-task",
  "description": "Fast inline approvals with inline debug",
  "tags": [
    "human-task",
    "hitl",
    "human-in-the-loop",
    "quick-form",
    "approval"
  ],
  "sortOrder": 50,
  "supportsErrorHandling": true,
  "display": {
    "label": "Quick Form",
    "icon": "users",
    "shape": "square"
  },
  "handleConfiguration": [
    {
      "position": "left",
      "handles": [
        {
          "id": "input",
          "type": "target",
          "handleType": "input"
        }
      ],
      "visible": true
    },
    {
      "position": "right",
      "handles": [
        {
          "id": "completed",
          "type": "source",
          "handleType": "output",
          "showButton": true,
          "constraints": {
            "forbiddenTargetCategories": [
              "trigger"
            ]
          }
        },
        {
          "id": "error",
          "label": "Error",
          "type": "source",
          "handleType": "output",
          "visible": "{inputs.errorHandlingEnabled}",
          "constraints": {
            "maxConnections": 1
          }
        }
      ],
      "visible": true
    },
    {
      "position": "top",
      "customPositionAndOffsets": {
        "right": 36,
        "width": 22
      },
      "handles": [
        {
          "id": "timeout",
          "label": "Timeout",
          "type": "source",
          "handleType": "output",
          "visible": "{inputs.timeLimitEnabled}",
          "labelVisibility": "hover"
        }
      ],
      "visible": true
    }
  ],
  "model": {
    "type": "bpmn:UserTask",
    "serviceType": "Actions.HITL"
  },
  "inputDefaults": {
    "schema": {
      "fields": [
        {
          "id": "comments",
          "type": "string",
          "label": "Comments",
          "direction": "output"
        }
      ],
      "outcomes": [
        {
          "id": "submit",
          "name": "Submit",
          "type": "string",
          "isPrimary": true,
          "action": "Continue"
        }
      ]
    },
    "enableDecisionSchema": false,
    "recipient": {
      "channels": [
        "Email",
        "ActionCenter"
      ],
      "connections": {},
      "assignee": {
        "type": "user"
      }
    }
  },
  "outputDefinition": {
    "output": {
      "type": "object",
      "description": "Task result data",
      "source": "=result",
      "var": "output"
    },
    "status": {
      "type": "string",
      "description": "Task completion status (completed, cancelled, timeout)",
      "source": "=result.Action",
      "var": "status"
    }
  },
  "form": {
    "id": "hitl-quick-form-properties",
    "title": "Quick Form Task Configuration",
    "sections": [
      {
        "id": "assignment",
        "title": "Assignment criteria",
        "collapsible": false,
        "defaultExpanded": true,
        "fields": [
          {
            "name": "inputs.recipient",
            "type": "custom",
            "component": "hitl-assignee-selector",
            "label": "",
            "description": ""
          }
        ]
      },
      {
        "id": "schema",
        "title": "Schema",
        "collapsible": true,
        "defaultExpanded": true,
        "fields": [
          {
            "name": "inputs.schema",
            "type": "custom",
            "component": "hitl-schema-editor",
            "label": "Task Schema",
            "description": "Define the input and output parameters for this task"
          }
        ]
      },
      {
        "id": "delivery",
        "title": "Delivery channels",
        "collapsible": false,
        "defaultExpanded": true,
        "fields": [
          {
            "name": "inputs.recipient",
            "type": "custom",
            "component": "hitl-channel-selector",
            "label": "Delivery Channels",
            "description": "Select where the task should be sent"
          }
        ]
      },
      {
        "id": "additional-properties",
        "title": "Additional properties",
        "collapsible": true,
        "defaultExpanded": true,
        "fields": [
          {
            "name": "inputs.title",
            "type": "text",
            "label": "Task title"
          },
          {
            "name": "inputs.priority",
            "type": "select",
            "label": "Priority",
            "options": [
              {
                "label": "Low",
                "value": "Low"
              },
              {
                "label": "Medium",
                "value": "Medium"
              },
              {
                "label": "High",
                "value": "High"
              }
            ]
          },
          {
            "name": "inputs.labels",
            "type": "text",
            "label": "Labels",
            "placeholder": "Comma-separated (e.g. finance,approval)"
          },
          {
            "name": "inputs.memorySpace",
            "type": "custom",
            "component": "hitl-memory-space-picker",
            "label": "Memory space",
            "description": "Attach a memory space so this task's inputs and outputs are written to it"
          }
        ]
      }
    ]
  },
  "runtimeConstraints": {
    "exclude": [
      "api-function"
    ]
  }
};

// Data Fabric steps cannot report their own errors; a sub-flow around them can. An End inside a
// sub-flow returns null when it maps a Data Fabric result directly, so a script hands the rows on.
const readConfigFlow = flow("readConfig").name("Read the setup of the process")
  .input({ processName: types.string }).output({ results: types.array })
  .step("configRows", dataFabricRead({ entity: "FaultTriageConfig", filters: [{ field: "processName", value: input("processName") }], resultMode: "multiple" }), { version: "1.4", label: "Read FaultTriageConfig" })
  .step("configList", script(script_configList, { returns: { results: "array" } }), { version: "1.1", label: "Hand the rows on" })
  .return({ results: out("configList", "results") })
  .build();

export default flow("50bf435b-effc-4b3e-9a8b-ecdbcd2c68d8")
  .schemaVersion("1.9")
  .name("FaultTriage")
  .definitions([decisionV1_4Definition, v2V2_7Definition, evaluateSystemOneV1_0_0Definition, switchV1_4Definition, quickFormV1_9Definition])
  .openTails()
  .trigger(onEvent({ connector: "uipath-http-webhook", event: "http-webhook", filters: [{ field: "request_body", contains: "job.faulted" }], connection: "6cac6605-f52b-4b8e-bc61-3d06bc4972c9", folder: "fa6e8c3a-a09b-423b-8d6d-40335ce26e70" }), { version: "1.0.0", label: "Receive the fault webhook", updates: { eventBody: out("start", "request_body") } })
  .output({ outcome: types.string, lane: types.string, verdicts: types.object, model: types.string, modelReason: types.string, pullRequestUrl: types.string })
  .var("eventBody", types.string, "")
  .var("cfgJevModel", types.string, "jev-1.14.0")
  .var("cfgGeminiModel", types.string, "gemini-decision-1")
  .var("cfgSimpleModel", types.string, "claude-sonnet-5-5")
  .var("cfgComplexModel", types.string, "claude-opus-5-5")
  .var("cfgCloseBelow", types.number, 0.3)
  .var("cfgAppPick", types.number, 0.6)
  .var("cfgUiStep", types.number, 0.5)
  .var("cfgTextEnough", types.number, 0.5)
  .var("cfgCredScreen", types.number, 0.6)
  .var("cfgCredCause", types.number, 0.7)
  .var("cfgInfraScreen", types.number, 0.6)
  .var("cfgInfraCause", types.number, 0.7)
  .var("cfgCodeCause", types.number, 0.7)
  .var("cfgCodeFix", types.number, 0.6)
  .var("cfgCodeScreen", types.number, 0.5)
  .var("cfgSimpleMaxBig", types.number, 0.3)
  .var("cfgSimpleMaxInvestigate", types.number, 0.5)
  .var("cfgSimpleTurns", types.number, 15)
  .var("cfgComplexTurns", types.number, 40)
  .var("shotLink", types.string, "")
  .var("geminiAnswers", types.object, {})
  .var("pr", types.object, {})
  .var("runEnded", types.boolean, false)
  .var("replayed", types.boolean, false)
  .var("cfgContact", types.string, "owner@example.com")
  .var("cfgWorkflowFile", types.string, "uipath-autofix.yml")
  .var("cfgSameFault", types.number, 0.9)
  .var("cfgMaybeSame", types.number, 0.5)
  .var("cfgCloseCause", types.number, 0.5)
  .entryPoint("debug", manual(), { inputs: { replay: { type: types.boolean, default: true, shared: "replayed" }, faultPayload: { type: types.string, default: "{\"Type\":\"job.faulted\",\"EventId\":\"fb92ce4022544c279c9bfef7e61b619a\",\"Timestamp\":\"2026-12-09T10:00:00Z\",\"Job\":{\"Id\":90210588,\"Key\":\"8b1e4d72-c09a-4f63-a5d1-6e2b9f04c718\",\"State\":\"Faulted\",\"Info\":\"Parse the invoice date as day/month/year: String \\u00272026-12-10\\u0027 was not recognized as a valid DateTime.\\r\\n\\r\\nSystem.FormatException: String \\u00272026-12-10\\u0027 was not recognized as a valid DateTime.\\r\\n   at System.DateTime.ParseExact(String s, String format, IFormatProvider provider)\\r\\n   at ReadInvoice.xaml: Parse the invoice date as day/month/year\",\"Release\":{\"Key\":\"5d0f4c1e-7a2b-4e8d-9b3c-1f6a2e8d4c90\",\"ProcessKey\":\"InvoiceEntry\",\"Name\":\"InvoiceEntry\"},\"InputArguments\":\"{\\\"in_Scenario\\\":\\\"date_format\\\"}\"},\"OrganizationUnitId\":1846383}", shared: "eventBody" } }, version: "1.0", label: "Replay a saved fault payload" }, (b) => b
    .stepToRef("readEvent"))
  .step("readEvent", script(script_readEvent, { returns: { jobKey: "string", folderId: "string", processName: "string", processKey: "string", error: "string", faultedAt: "string" } }), { version: "1.1", label: "Read the message" })
  .branch("fromWebhook", js`$vars.replayed !== true`, (t) => t
    .step("lookupJob", http({ url: "/odata/Jobs", headers: { "X-UIPATH-OrganizationUnitId": out("readEvent", "folderId") }, query: { $filter: js`\`Key eq \${$vars.readEvent.output.jobKey}\``, $expand: "Release", $top: "1" }, retryCount: 2, returns: { value: "array" }, managed: true, connection: "492aeb15-59a0-4e5c-bc65-e5dd247be6d5", folder: "fa6e8c3a-a09b-423b-8d6d-40335ce26e70", targetConnector: "uipath-uipath-orchestrator" }), { version: "2.7", label: "Look up the job in Orchestrator" })
    .stepToRef("error", "fault"), (e) => e, { version: "1.4", label: "Sent by the webhook?" })
  .step("fault", script(script_fault, { returns: { known: "boolean", jobKey: "string", jobId: "number", folderId: "string", processName: "string", processKey: "string", error: "string", faultedAt: "string", faultsFilter: "string", tasksFilter: "string" } }), { version: "1.1", label: "Take the facts from Orchestrator" })
  .stepToRef("error", "explain")
  .branch("refused", js`$vars.fault.output.known !== true`, (t) => t
    .return({ outcome: js`"refused"`, lane: js`""`, verdicts: js`({})`, model: js`""`, modelReason: js`""`, pullRequestUrl: js`""` }, { name: "endRefused", version: "1.0", label: "End: no such failed job" }),
    (e) => e, { version: "1.4", label: "No such failed job?" })
  .step("readFaults", http({ url: "/odata/Jobs", headers: { "X-UIPATH-OrganizationUnitId": out("fault", "folderId") }, query: { $filter: out("fault", "faultsFilter"), $orderby: "EndTime desc", $top: "100", $select: "Id,Key,EndTime,Info" }, retryCount: 2, returns: { value: "array" }, managed: true, connection: "492aeb15-59a0-4e5c-bc65-e5dd247be6d5", folder: "fa6e8c3a-a09b-423b-8d6d-40335ce26e70", targetConnector: "uipath-uipath-orchestrator" }), { version: "2.7", label: "Read the earlier faults of this process" })
  .stepToRef("error", "explain")
  .step("readTasks", http({ url: "/odata/Tasks/UiPath.Server.Configuration.OData.GetTasksAcrossFolders", query: { $filter: out("fault", "tasksFilter"), $orderby: "Id desc", $top: "100", $select: "Id,Title" }, retryCount: 2, returns: { value: "array" }, managed: true, connection: "492aeb15-59a0-4e5c-bc65-e5dd247be6d5", folder: "fa6e8c3a-a09b-423b-8d6d-40335ce26e70", targetConnector: "uipath-uipath-orchestrator" }), { version: "2.7", label: "Read the open tasks of this process" })
  .stepToRef("error", "explain")
  .step("compare", script(script_compare, { returns: { number: "string", title: "string", quiet: "boolean", reason: "string", askSame: "boolean", state: "object", questions: "object", numbers: "object" } }), { version: "1.1", label: "Compare with the earlier faults" })
  .stepToRef("error", "explain")
  .branch("askSame", js`$vars.compare.output.askSame === true`, (t) => t
    .step("askSameFault", connector("uipath-typesafe-typesafe", "evaluate-system-one-", { state: js`($vars.compare.output.state)`, questions: js`($vars.compare.output.questions)`, model: js`($vars.cfgJevModel)` }, { connection: "1b00a5d4-57c9-4791-b828-f84e61fd369f", folder: "fa6e8c3a-a09b-423b-8d6d-40335ce26e70", carried: { method: "POST", endpoint: "/systemone", operation: "create", fields: [{ name: "state", location: "body" }, { name: "questions", location: "body" }, { name: "model", location: "body" }] } }), { version: "1.0.0", label: "Ask Jev if it is about the same" })
    .stepToRef("error", "handled"), (e) => e, { version: "1.4", label: "Ask Jev about similar faults?" })
  .step("handled", script(script_handled, { returns: { quiet: "boolean", reason: "string", hint: "string" } }), { version: "1.1", label: "Is someone already on it?" })
  .stepToRef("error", "explain")
  .branch("isHandled", js`$vars.handled.output.quiet === true`, (t) => t
    .return({ outcome: js`"already_handled"`, lane: js`""`, verdicts: js`({})`, model: js`""`, modelReason: out("handled", "reason"), pullRequestUrl: js`""` }, { name: "endHandled", version: "1.0", label: "End: this fault is already being handled" }),
    (e) => e, { version: "1.4", label: "Already being handled?" })
  .step("configOf", subflow(readConfigFlow, { processName: out("fault", "processName") }), { label: "Read the setup of this process" })
  .stepToRef("error", "explain")
  .branch("notMapped", js`$vars.configOf.output.results.length === 0`, (t) => t
    .return({ outcome: js`"not_mapped"`, lane: js`""`, verdicts: js`({})`, model: js`""`, modelReason: js`""`, pullRequestUrl: js`""` }, { name: "endNotMapped", version: "1.0", label: "End: process not in FaultTriageConfig" }),
    (e) => e, { version: "1.4", label: "Process not mapped?" })
  .step("getLogs", http({ url: "/odata/RobotLogs", headers: { "X-UIPATH-OrganizationUnitId": out("fault", "folderId") }, query: { $filter: js`\`JobKey eq \${$vars.fault.output.jobKey}\``, $orderby: "TimeStamp desc", $top: "100" }, managed: true, connection: "492aeb15-59a0-4e5c-bc65-e5dd247be6d5", folder: "fa6e8c3a-a09b-423b-8d6d-40335ce26e70", targetConnector: "uipath-uipath-orchestrator", returns: { value: "array" } }), { version: "2.7", label: "Read the job's log tail" })
  .stepToRef("error", "explain")
  .step("findShot", script(script_findShot, { returns: { found: "boolean", bucket: "string", path: "string", mimeType: "string", bucketFilter: "string", pathQuery: "string" } }), { version: "1.1", label: "Find the screenshot in the log" })
  .stepToRef("error", "explain")
  .step("buildJev", script(script_buildJev, { returns: { logTail: "string", state: "string", questions: "object", apps: "array" } }), { version: "1.1", label: "Build the Jev request" })
  .stepToRef("error", "explain")
  .step("askJev", connector("uipath-typesafe-typesafe", "evaluate-system-one-", { state: js`($vars.buildJev.output.state)`, questions: js`($vars.buildJev.output.questions)`, model: js`($vars.cfgJevModel)` }, { connection: "1b00a5d4-57c9-4791-b828-f84e61fd369f", folder: "fa6e8c3a-a09b-423b-8d6d-40335ce26e70", carried: { method: "POST", endpoint: "/systemone", operation: "create", fields: [{ name: "state", location: "body" }, { name: "questions", location: "body" }, { name: "model", location: "body" }] } }), { version: "1.0.0", label: "Ask Jev To Check the Logs" })
  .stepToRef("error", "explain")
  .branch("closeIt", js`$vars.askJev.output.answers.is_real.noul < $vars.cfgCloseBelow && Math.max($vars.askJev.output.answers.cause.probabilities.credentials, $vars.askJev.output.answers.cause.probabilities.infrastructure, $vars.askJev.output.answers.cause.probabilities.code_defect) < $vars.cfgCloseCause`, (t) => t
    .return({ outcome: js`"closed"`, lane: js`"closed"`, verdicts: js`({ jev: $vars.askJev.output.answers, gemini: "not asked: Jev reads no real issue" })`, model: js`""`, modelReason: js`""`, pullRequestUrl: js`""` }, { name: "endClosed", version: "1.0", label: "End: no real issue, closed" }),
    (e) => e, { version: "1.4", label: "Jev reads no real issue?" })
  .branch("needScreen", js`$vars.findShot.output.found === true && $vars.askJev.output.answers.ui_step.noul >= $vars.cfgUiStep && $vars.askJev.output.answers.text_enough.noul < $vars.cfgTextEnough`, (t) => t
    .step("findBucket", http({ url: "/odata/Buckets", headers: { "X-UIPATH-OrganizationUnitId": out("fault", "folderId") }, query: { $filter: out("findShot", "bucketFilter"), $top: "1", $select: "Id,Name" }, retryCount: 2, returns: { value: "array" }, managed: true, connection: "492aeb15-59a0-4e5c-bc65-e5dd247be6d5", folder: "fa6e8c3a-a09b-423b-8d6d-40335ce26e70", targetConnector: "uipath-uipath-orchestrator" }), { version: "2.7", label: "Find the bucket in the job's folder" })
    .stepToRef("error", "route")
    .step("getShotLink", http({ url: js`\`/odata/Buckets(\${($vars.findBucket.output.body.value[0] || { Id: 0 }).Id})/UiPath.Server.Configuration.OData.GetReadUri\``, headers: { "X-UIPATH-OrganizationUnitId": out("fault", "folderId") }, query: { path: out("findShot", "pathQuery"), expiryInMinutes: "1440" }, managed: true, connection: "492aeb15-59a0-4e5c-bc65-e5dd247be6d5", folder: "fa6e8c3a-a09b-423b-8d6d-40335ce26e70", targetConnector: "uipath-uipath-orchestrator", returns: { Uri: "string" } }), { version: "2.7", label: "Get the screenshot link", updates: { shotLink: out("getShotLink", "body.Uri") } })
    .stepToRef("error", "route")
    .step("buildGemini", script(script_buildGemini, { returns: { requestBody: "string" } }), { version: "1.1", label: "Build the Gemini request" })
    .step("askGemini", http({ url: "/v1beta/decisions", method: "POST", headers: { "Content-Type": "application/json" }, body: js`($vars.buildGemini.output.requestBody)`, managed: true, connection: "19aa98b4-01ea-41c3-bbe0-c2ccec27a0f8", folder: "fa6e8c3a-a09b-423b-8d6d-40335ce26e70", returns: { answers: "object" } }), { version: "2.7", label: "Ask Gemini Screen Analysis", updates: { geminiAnswers: out("askGemini", "body.answers") } })
    .stepToRef("error", "explain"), (e) => e, { version: "1.4", label: "Screen failure with a screenshot?" })
  .step("route", script(script_route, { returns: { lane: "string", model: "string", maxTurns: "number", modelReason: "string", verdicts: "object", evidence: "object", dispatchBody: "object" } }), { version: "1.1", label: "Pick the fix lane and Claude model" })
  .stepToRef("error", "explain")
  .step("findOwner", script(script_findOwner, { returns: { app: "string", appProbability: "number", ownerColumn: "string", ownerEmail: "string", matches: "number", ownerMissing: "boolean", repo: "string", baseBranch: "string", repoMissing: "boolean" } }), { version: "1.1", label: "Find the owner and the repository" })
  .stepToRef("error", "explain")
  .branch("ownerMissing", js`$vars.findOwner.output.ownerMissing === true`, (t) => t
    .stepToRef("explain"), (e) => e, { version: "1.4", label: "Owner missing?" })
  .switch("byLane", out("route", "lane"), [
    { value: "infra", label: "Infrastructure", body: (b) => b
      .step("platformTask", hitl({ variant: "quick-form", title: "=js:\"Restore the system: \" + $vars.compare.output.title", priority: "Medium", recipient: { channels: ["ActionCenter"], assignee: { type: "user", value: "=js:$vars.findOwner.output.ownerEmail" } }, fields: [{ id: "process", label: "Process", type: "string", direction: "input", value: out("route", "evidence.process"), controlType: "textarea" }, { id: "application", label: "Application", type: "string", direction: "input", value: out("findOwner", "app") }, { id: "jobkey", label: "Job key", type: "string", direction: "input", value: out("route", "evidence.jobKey"), controlType: "textarea" }, { id: "error", label: "Error", type: "string", direction: "input", value: out("route", "evidence.error"), controlType: "textarea" }, { id: "logtail", label: "Log tail", type: "string", direction: "input", value: out("route", "evidence.logTail"), controlType: "textarea" }, { id: "jev", label: "Jev's answers", type: "string", direction: "input", value: out("route", "evidence.jev"), controlType: "textarea" }, { id: "screen", label: "Gemini's screen answer", type: "string", direction: "input", value: out("route", "evidence.screen"), controlType: "textarea" }, { id: "reasons", label: "Why this lane", type: "string", direction: "input", value: out("route", "evidence.reasons"), controlType: "textarea" }, { id: "screenshot", label: "Screenshot link", type: "string", direction: "input", value: out("route", "evidence.screenshot"), controlType: "textarea" }, { id: "platformnote", label: "Note", type: "string", direction: "output", controlType: "textarea", description: "What you did outside the flow." }], outcomes: ["Done"] }), { version: "1.9", label: "Platform-team task" })
      .return({ outcome: js`"task_created"`, lane: out("route", "lane"), verdicts: out("route", "verdicts"), model: js`""`, modelReason: js`""`, pullRequestUrl: js`""` }, { name: "end2", version: "1.0", label: "End: handed to platform team" }) },
    { value: "creds", label: "Credentials", body: (b) => b
      .step("credTask", hitl({ variant: "quick-form", title: "=js:\"Fix the sign-in: \" + $vars.compare.output.title", priority: "Medium", recipient: { channels: ["ActionCenter"], assignee: { type: "user", value: "=js:$vars.findOwner.output.ownerEmail" } }, fields: [{ id: "process", label: "Process", type: "string", direction: "input", value: out("route", "evidence.process"), controlType: "textarea" }, { id: "application", label: "Application", type: "string", direction: "input", value: out("findOwner", "app") }, { id: "jobkey", label: "Job key", type: "string", direction: "input", value: out("route", "evidence.jobKey"), controlType: "textarea" }, { id: "error", label: "Error", type: "string", direction: "input", value: out("route", "evidence.error"), controlType: "textarea" }, { id: "logtail", label: "Log tail", type: "string", direction: "input", value: out("route", "evidence.logTail"), controlType: "textarea" }, { id: "jev", label: "Jev's answers", type: "string", direction: "input", value: out("route", "evidence.jev"), controlType: "textarea" }, { id: "screen", label: "Gemini's screen answer", type: "string", direction: "input", value: out("route", "evidence.screen"), controlType: "textarea" }, { id: "reasons", label: "Why this lane", type: "string", direction: "input", value: out("route", "evidence.reasons"), controlType: "textarea" }, { id: "screenshot", label: "Screenshot link", type: "string", direction: "input", value: out("route", "evidence.screenshot"), controlType: "textarea" }, { id: "crednote", label: "Note", type: "string", direction: "output", controlType: "textarea", description: "What you did outside the flow." }], outcomes: ["Done"] }), { version: "1.9", label: "Credential-owner task" })
      .return({ outcome: js`"task_created"`, lane: out("route", "lane"), verdicts: out("route", "verdicts"), model: js`""`, modelReason: js`""`, pullRequestUrl: js`""` }, { name: "end3", version: "1.0", label: "End: handed to credential owner" }) },
    { value: "code", label: "Code", body: (b) => b
      .branch("repoMissing", js`$vars.findOwner.output.repoMissing === true`, (t) => t
        .stepToRef("explain"), (e) => e, { version: "1.4", label: "Repository missing?" })
      .step("dispatch", http({ returns: { workflow_run_id: "number", html_url: "string" }, url: js`\`/repos/\${$vars.findOwner.output.repo}/actions/workflows/\${$vars.cfgWorkflowFile}/dispatches\``, method: "POST", headers: { "Content-Type": "application/json" }, body: js`(JSON.stringify({ ref: $vars.findOwner.output.baseBranch, inputs: $vars.route.output.dispatchBody, return_run_details: true }))`, managed: true, connection: "6a0f3ba7-b68f-4de6-8885-e81fb3b53ee6", folder: "fa6e8c3a-a09b-423b-8d6d-40335ce26e70", targetConnector: "uipath-microsoft-github" }), { version: "2.7", label: "Start the fix Action" })
      .stepToRef("error", "explain")
      .doWhile("waitRun", js`$vars.runEnded !== true`, (w) => w
        .step("pause", delay({ duration: "PT2M" }), { version: "1.0", label: "Wait 2 minutes" })
        .step("readRun", http({ url: js`\`/repos/\${$vars.findOwner.output.repo}/actions/runs/\${$vars.dispatch.output.body.workflow_run_id}\``, retryCount: 3, returns: { status: "string" }, managed: true, connection: "6a0f3ba7-b68f-4de6-8885-e81fb3b53ee6", folder: "fa6e8c3a-a09b-423b-8d6d-40335ce26e70", targetConnector: "uipath-microsoft-github" }), { version: "2.7", label: "Read the Action's run", updates: { runEnded: js`$vars.readRun.output.body.status === "completed"` } }), { limit: 360, version: "1.0", label: "Wait for the fix Action, up to 12 hours" })
      .onError((h) => h.stepToRef("explain"))
      .step("readArtifacts", http({ url: js`\`/repos/\${$vars.findOwner.output.repo}/actions/runs/\${$vars.dispatch.output.body.workflow_run_id}/artifacts\``, query: { per_page: "100" }, retryCount: 3, returns: { artifacts: "array" }, managed: true, connection: "6a0f3ba7-b68f-4de6-8885-e81fb3b53ee6", folder: "fa6e8c3a-a09b-423b-8d6d-40335ce26e70", targetConnector: "uipath-microsoft-github" }), { version: "2.7", label: "Read the result of the fix Action" })
      .stepToRef("error", "explain")
      .step("runResult", script(script_runResult, { returns: { kind: "string", number: "number", url: "string" } }), { version: "1.1", label: "Pull request, issue, comment or nothing" })
      .branch("gotPr", js`$vars.runResult.output.kind === "pr"`, (p) => p
        .step("readPr", http({ url: js`\`/repos/\${$vars.findOwner.output.repo}/pulls/\${$vars.runResult.output.number}\``, retryCount: 3, returns: { number: "number", html_url: "string", title: "string", body: "string", head: "object" }, managed: true, connection: "6a0f3ba7-b68f-4de6-8885-e81fb3b53ee6", folder: "fa6e8c3a-a09b-423b-8d6d-40335ce26e70", targetConnector: "uipath-microsoft-github" }), { version: "2.7", label: "Read the pull request", updates: { pr: js`({ number: $vars.readPr.output.body.number, url: $vars.readPr.output.body.html_url, title: $vars.readPr.output.body.title, body: $vars.readPr.output.body.body, sha: $vars.readPr.output.body.head.sha })` } })
        .stepToRef("error", "explain")
        .stepSwitch("mergeApproval", hitl({ variant: "quick-form", title: "=js:\"Approve the fix: \" + $vars.compare.output.title", priority: "Medium", recipient: { channels: ["ActionCenter"], assignee: { type: "user", value: "=js:$vars.findOwner.output.ownerEmail" } }, fields: [{ id: "prlink", label: "Pull request", type: "string", direction: "input", value: js`$vars.pr.url` }, { id: "prsummary", label: "Fix summary (what broke, root cause, change, build)", type: "string", direction: "input", value: js`$vars.pr.body`, controlType: "textarea" }, { id: "model", label: "Model used and why", type: "string", direction: "input", value: out("route", "modelReason") }, { id: "process", label: "Process", type: "string", direction: "input", value: out("route", "evidence.process"), controlType: "textarea" }, { id: "application", label: "Application", type: "string", direction: "input", value: out("findOwner", "app") }, { id: "jobkey", label: "Job key", type: "string", direction: "input", value: out("route", "evidence.jobKey"), controlType: "textarea" }, { id: "error", label: "Error", type: "string", direction: "input", value: out("route", "evidence.error"), controlType: "textarea" }, { id: "jev", label: "Jev's answers", type: "string", direction: "input", value: out("route", "evidence.jev"), controlType: "textarea" }, { id: "screen", label: "Gemini's screen answer", type: "string", direction: "input", value: out("route", "evidence.screen"), controlType: "textarea" }, { id: "screenshot", label: "Screenshot link", type: "string", direction: "input", value: out("route", "evidence.screenshot"), controlType: "textarea" }, { id: "mergenotes", label: "Notes", type: "string", direction: "output", controlType: "textarea", description: "Expected when you reject: they are posted on the pull request." }], outcomes: ["Approve merge", "Reject"], outcomePorts: true }), [
          { value: "Approve merge", body: (a) => a
            .step("merge", http({ returns: { merged: "boolean", message: "string" }, url: js`(\`/repos/\${$vars.findOwner.output.repo}/pulls/\${$vars.pr.number}/merge\`)`, method: "PUT", headers: { "Content-Type": "application/json" }, body: js`JSON.stringify({ merge_method: "squash", sha: $vars.pr.sha })`, managed: true, connection: "6a0f3ba7-b68f-4de6-8885-e81fb3b53ee6", folder: "fa6e8c3a-a09b-423b-8d6d-40335ce26e70", targetConnector: "uipath-microsoft-github" }), { version: "2.7", label: "Squash-merge the approved commit" })
            .stepToRef("error", "explain")
            .branch("merged", js`$vars.merge.output.body.merged === true`, (t) => t
              .return({ outcome: js`"merged"`, lane: out("route", "lane"), verdicts: out("route", "verdicts"), model: out("route", "model"), modelReason: out("route", "modelReason"), pullRequestUrl: js`$vars.pr.url` }, { name: "end4", version: "1.0", label: "End: fix merged" }),
              (e) => e.stepToRef("explain"), { version: "1.4", label: "GitHub confirmed the merge?" }) },
          { value: "Reject", body: (r) => r
            .step("rejectNote", script(script_rejectNote, { returns: { body: "string" } }), { version: "1.1", label: "Write the comment for GitHub" })
            .step("commentReject", http({ url: js`\`/repos/\${$vars.findOwner.output.repo}/issues/\${$vars.pr.number}/comments\``, method: "POST", headers: { "Content-Type": "application/json" }, body: js`($vars.rejectNote.output.body)`, managed: true, connection: "6a0f3ba7-b68f-4de6-8885-e81fb3b53ee6", folder: "fa6e8c3a-a09b-423b-8d6d-40335ce26e70", targetConnector: "uipath-microsoft-github" }), { version: "2.7", label: "Post the notes on the pull request" })
            .stepToRef("error", "explain")
            .step("closePr", http({ url: js`\`/repos/\${$vars.findOwner.output.repo}/pulls/\${$vars.pr.number}\``, method: "PATCH", headers: { "Content-Type": "application/json" }, body: "{\"state\":\"closed\"}", returns: { state: "string" }, managed: true, connection: "6a0f3ba7-b68f-4de6-8885-e81fb3b53ee6", folder: "fa6e8c3a-a09b-423b-8d6d-40335ce26e70", targetConnector: "uipath-microsoft-github" }), { version: "2.7", label: "Close the pull request" })
            .stepToRef("error", "explain")
            .return({ outcome: js`"rejected"`, lane: out("route", "lane"), verdicts: out("route", "verdicts"), model: out("route", "model"), modelReason: out("route", "modelReason"), pullRequestUrl: js`$vars.pr.url` }, { name: "end5", version: "1.0", label: "End: fix rejected, pull request closed" }) },
        ], { version: "1.9", label: "Review the fix pull request" }), (n) => n, { version: "1.4", label: "Pull request?" })
      .branch("gotComment", js`$vars.runResult.output.kind === "comment"`, (c) => c
        .return({ outcome: js`"already_tracked"`, lane: out("route", "lane"), verdicts: out("route", "verdicts"), model: out("route", "model"), modelReason: out("route", "modelReason"), pullRequestUrl: out("runResult", "url") }, { name: "endTracked", version: "1.0", label: "End: GitHub already has an open thread for this fault" }),
        (n) => n, { version: "1.4", label: "Only a comment on an open thread?" }) },
  ], (d) => d, { version: "1.4", label: "Branch by fault lane" })
  .step("explain", script(script_explain, { returns: { to: "string", title: "string", what: "string", link: "string", process: "string", application: "string", jobKey: "string", jobError: "string", logTail: "string", jev: "string", screen: "string", reasons: "string", lane: "string", verdicts: "object", pullRequestUrl: "string" } }), { version: "1.1", label: "Say what happened and who can act" })
  .step("tellPerson", hitl({ variant: "quick-form", title: "=js:$vars.explain.output.title", priority: "Medium", recipient: { channels: ["ActionCenter"], assignee: { type: "user", value: "=js:$vars.explain.output.to" } }, fields: [
    { id: "what", label: "What happened", type: "string", direction: "input", value: out("explain", "what"), controlType: "textarea" },
    { id: "link", label: "Link", type: "string", direction: "input", value: out("explain", "link") },
    { id: "process", label: "Process", type: "string", direction: "input", value: out("explain", "process") },
    { id: "application", label: "Application", type: "string", direction: "input", value: out("explain", "application") },
    { id: "jobkey", label: "Job key", type: "string", direction: "input", value: out("explain", "jobKey") },
    { id: "error", label: "Error", type: "string", direction: "input", value: out("explain", "jobError"), controlType: "textarea" },
    { id: "logtail", label: "Log tail", type: "string", direction: "input", value: out("explain", "logTail"), controlType: "textarea" },
    { id: "jev", label: "Jev's answers", type: "string", direction: "input", value: out("explain", "jev"), controlType: "textarea" },
    { id: "screen", label: "Gemini's screen answer", type: "string", direction: "input", value: out("explain", "screen"), controlType: "textarea" },
    { id: "reasons", label: "Why this lane", type: "string", direction: "input", value: out("explain", "reasons"), controlType: "textarea" },
    { id: "personnote", label: "Note", type: "string", direction: "output", controlType: "textarea", description: "What you did outside the flow." }], outcomes: ["Done"] }), { version: "1.9", label: "Tell the person who can act" })
  .return({ outcome: js`"handed_to_person"`, lane: out("explain", "lane"), verdicts: out("explain", "verdicts"), model: js`""`, modelReason: js`""`, pullRequestUrl: out("explain", "pullRequestUrl") }, { name: "endTold", version: "1.0", label: "End: handed to a person" })
  .layout({
    nodes: {
      start: { position: { x: 256, y: 144 }, size: { width: 96, height: 96 }, collapsed: false },
      readEvent: { position: { x: 448, y: 144 }, size: { width: 96, height: 96 }, collapsed: false },
      notMapped: { position: { x: 832, y: 144 }, size: { width: 96, height: 96 }, collapsed: false },
      endNotMapped: { position: { x: 1024, y: -32 }, size: { width: 96, height: 96 }, collapsed: false },
      getLogs: { position: { x: 1024, y: 144 }, size: { width: 96, height: 96 }, collapsed: false },
      buildJev: { position: { x: 1216, y: 144 }, size: { width: 96, height: 96 }, collapsed: false },
      askJev: { position: { x: 1408, y: 144 }, size: { width: 96, height: 96 }, collapsed: false },
      closeIt: { position: { x: 1600, y: 144 }, size: { width: 96, height: 96 }, collapsed: false },
      needScreen: { position: { x: 1792, y: 320 }, size: { width: 96, height: 96 }, collapsed: false },
      getShotLink: { position: { x: 1984, y: 304 }, size: { width: 96, height: 96 }, collapsed: false },
      buildGemini: { position: { x: 2176, y: 304 }, size: { width: 96, height: 96 }, collapsed: false },
      askGemini: { position: { x: 2368, y: 304 }, size: { width: 96, height: 96 }, collapsed: false },
      route: { position: { x: 2560, y: 304 }, size: { width: 96, height: 96 }, collapsed: false },
      findOwner: { position: { x: 2752, y: 304 }, size: { width: 96, height: 96 }, collapsed: false },
      ownerMissing: { position: { x: 2944, y: 304 }, size: { width: 96, height: 96 }, collapsed: false },
      byLane: { position: { x: 3136, y: 272 }, size: { width: 96, height: 160 }, collapsed: false },
      platformTask: { position: { x: 3344, y: -64 }, size: { width: 96, height: 96 }, collapsed: false },
      end2: { position: { x: 3536, y: -64 }, size: { width: 96, height: 96 }, collapsed: false },
      credTask: { position: { x: 3344, y: 128 }, size: { width: 96, height: 96 }, collapsed: false },
      end3: { position: { x: 3536, y: 128 }, size: { width: 96, height: 96 }, collapsed: false },
      repoMissing: { position: { x: 3728, y: 320 }, size: { width: 96, height: 96 }, collapsed: false },
      dispatch: { position: { x: 3920, y: 320 }, size: { width: 96, height: 96 }, collapsed: false },
      pause: { position: { x: 144, y: 112 }, size: { width: 96, height: 96 }, collapsed: false },
      mergeApproval: { position: { x: 5552, y: 496 }, size: { width: 96, height: 96 }, collapsed: false },
      merge: { position: { x: 5744, y: 480 }, size: { width: 96, height: 96 }, collapsed: false },
      end4: { position: { x: 5936, y: 480 }, size: { width: 96, height: 96 }, collapsed: false },
      commentReject: { position: { x: 5744, y: 672 }, size: { width: 96, height: 96 }, collapsed: false },
      end5: { position: { x: 5936, y: 672 }, size: { width: 96, height: 96 }, collapsed: false },
      debug: { position: { x: 256, y: 304 }, size: { width: 96, height: 96 }, collapsed: false },
    },
    edges: {
      "closeIt->needScreen": { routedWaypoints: [{ x: 1744, y: 208, id: "edge_6-r0" }, { x: 1744, y: 368, id: "edge_6-r1" }] },
      "needScreen->route": { routedWaypoints: [{ x: 1936, y: 384, id: "edge_11-r0" }, { x: 1936, y: 496, id: "edge_11-r1" }, { x: 2512, y: 496, id: "edge_11-r2" }, { x: 2512, y: 352, id: "edge_11-r3" }] },
      "byLane->platformTask": { routedWaypoints: [{ x: 3280, y: 304, id: "edge_13-r0" }, { x: 3280, y: -16, id: "edge_13-r1" }] },
      "byLane->credTask": { routedWaypoints: [{ x: 3296, y: 336, id: "edge_15-r0" }, { x: 3296, y: 176, id: "edge_15-r1" }] },
      "noPr->stopNoPr": { routedWaypoints: [{ x: 5312, y: 384, id: "edge_26-r0" }, { x: 5312, y: 544, id: "edge_26-r1" }] },
      "merge->end4": { routedWaypoints: [{ x: 5504, y: 560, id: "edge_29-r0" }, { x: 5504, y: 720, id: "edge_29-r1" }] },
      "commentReject->end5": { routedWaypoints: [{ x: 3280, y: 400, id: "edge_31-r0" }, { x: 3280, y: 560, id: "edge_31-r1" }] },
    },
  })
  .build();

function script_buildJev($vars: FlowVars) {
  const ev = $vars.fault.output;
  // The newest 20 lines; Jev and the people read them oldest to newest.
  const rows        = $vars.getLogs.output.body.value.slice(0, 20);
  const logTail = rows.slice().reverse().map((r     ) => "[" + r.Level + "] " + r.Message).join("\n");
  const state = "Process: " + ev.processName + "\n"
    + "Error: " + ev.error + "\n"
    + "Robot log tail, oldest to newest:\n" + logTail;
  // One option per application mapped to this process in FaultTriageConfig.
  const owners = $vars.configOf.output.results;
  const apps = owners
    .filter((r, i) => owners.findIndex((x) => x.appName === r.appName) === i)
    .map((r, i) => ({ key: "app_" + (i + 1), name: r.appName, text: r.appName + ": " + r.appDescription }));
  const appQuestion = apps.length === 0 ? {} : {
    app: {
      type: "choice",
      instructions: "Which application did the robot fail on?",
      criteria: {
        ...Object.fromEntries(apps.map((x) => [x.key, x.text])),
        none_of_these: "None of the listed applications.",
      },
    },
  };
  const questions = {
    is_real: {
      type: "noul",
      instructions: "Does this failure need someone to act? Answer no for an outcome the process reported on purpose, such as an invoice refused as already submitted.",
      criteria: { true: "Someone has to act: the run failed for a reason nobody intended.", false: "The process reported this outcome on purpose; nobody has to act." },
    },
    cause: {
      type: "choice",
      instructions: "Which cause explains this failure?",
      criteria: {
        infrastructure: "The target system or the network is down or erroring.",
        credentials: "The robot's sign-in failed or its password expired.",
        code_defect: "The automation's logic is wrong for valid input.",
        other: "Something else.",
      },
    },
    ui_step: {
      type: "noul",
      instructions: "Did the robot fail on a screen step: finding, clicking, typing into or reading something on screen?",
    },
    text_enough: {
      type: "noul",
      instructions: "Do the error and the log alone show what went wrong, without seeing the screen? Answer no when the screen could show something the text doesn't, such as a changed page, a sign-in or expired-password page, or an error page.",
    },
    fix_in_code: {
      type: "noul",
      instructions: "Can a change to the automation's code alone fix this failure, with no change to the target system, its data or the robot's credentials?",
    },
    fix_complexity: {
      type: "score",
      instructions: "How big is the code change that would fix this failure?",
      criteria: [
        "One-line change at the failing line.",
        "Small change in one workflow.",
        "New logic or changes across workflows.",
        "Redesign, or not scopable from the evidence.",
      ],
    },
    needs_investigation: {
      type: "noul",
      instructions: "Is the root cause not visible in the error or the log, so the fixer must explore the code, the data or the target app first?",
    },
    ...appQuestion,
  };
  return {
    logTail: logTail,
    state: state,
    questions: questions,
    apps: apps,
  };
}

function script_findShot($vars: FlowVars) {
  // A robot that works on a screen takes a screenshot when it fails, puts it in a storage bucket and
  // logs where: "Failure screenshot uploaded to bucket <bucket> as <path>". The newest line counts.
  // No such line means no screenshot, and then Gemini is not asked.
  const line = /^Failure screenshot uploaded to bucket (.+?) as (.+\.(png|jpe?g))\s*$/i;
  const hits = $vars.getLogs.output.body.value.map((r: any) => line.exec(String(r.Message))).filter((m: any) => m !== null);
  const bucket = hits.length > 0 ? hits[0][1].trim() : "";
  const path = hits.length > 0 ? hits[0][2].trim() : "";
  return {
    found: hits.length > 0,
    bucket: bucket,
    path: path,
    mimeType: /\.png$/i.test(path) ? "image/png" : "image/jpeg",
    // Encoded, because the Orchestrator connection passes query values on as they are.
    bucketFilter: encodeURIComponent("Name eq '" + bucket.replace(/'/g, "''") + "'"),
    pathQuery: encodeURIComponent(path),
  };
}

function script_buildGemini($vars: FlowVars) {
  const body = {
    model: $vars.cfgGeminiModel,
    input: [
      { type: "text", text: "Screenshot of the browser at the moment an unattended robot failed:\n" },
      { type: "image", uri: $vars.shotLink, mime_type: $vars.findShot.output.mimeType },
    ],
    questions: {
      screen_state: {
        type: "choice",
        instructions: "Which screen is the robot on in this screenshot?",
        criteria: {
          app_normal: "The normal working screen, possibly showing a validation or rejection message.",
          login_or_password_expired: "A sign-in page or a page saying the password has expired.",
          error_page: "An error page, such as a 503 or a browser error.",
          other: "Anything else.",
        },
      },
    },
  };
  return { requestBody: JSON.stringify(body) };
}

function script_route($vars: FlowVars) {
  const ev = $vars.fault.output;
  const a      = $vars.askJev.output.answers;
  // Asked when the screen gate (needScreen) let Gemini run and the screenshot could be opened. A
  // missing screenshot is not an error: the lane then follows from the text alone.
  const shot = $vars.findShot.output;
  const onScreen = a.ui_step.noul >= $vars.cfgUiStep && a.text_enough.noul < $vars.cfgTextEnough;
  const asked = onScreen && shot.found && !$vars.findBucket?.error && !$vars.getShotLink?.error;
  const gem      = $vars.geminiAnswers;
  const r2 = (x        ) => Math.round(x * 100) / 100;

  const j = {
    isReal: a.is_real.noul,
    uiStep: a.ui_step.noul,
    textEnough: a.text_enough.noul,
    credentials: a.cause.probabilities.credentials,
    infrastructure: a.cause.probabilities.infrastructure,
    codeDefect: a.cause.probabilities.code_defect,
    fixInCode: a.fix_in_code.noul,
    complexity: a.fix_complexity.score,
    // The chance that the fix is more than a small change. The score alone can hide a split answer.
    bigChange: a.fix_complexity.probabilities["2"] + a.fix_complexity.probabilities["3"],
    investigate: a.needs_investigation.noul,
  };
  const g      = asked ? gem.screen_state.probabilities : {};

  // Lane: first match wins, screen evidence first. Gemini not asked is by design, not a failure.
  let lane = "unsure";
  let why = "no rule matched";
  if (asked && g.login_or_password_expired >= $vars.cfgCredScreen) {
    lane = "creds"; why = "Gemini login_or_password_expired " + r2(g.login_or_password_expired) + " >= " + $vars.cfgCredScreen;
  } else if (asked && g.error_page >= $vars.cfgInfraScreen) {
    lane = "infra"; why = "Gemini error_page " + r2(g.error_page) + " >= " + $vars.cfgInfraScreen;
  } else if (j.credentials >= $vars.cfgCredCause) {
    lane = "creds"; why = "Jev credentials " + r2(j.credentials) + " >= " + $vars.cfgCredCause;
  } else if (j.infrastructure >= $vars.cfgInfraCause) {
    lane = "infra"; why = "Jev infrastructure " + r2(j.infrastructure) + " >= " + $vars.cfgInfraCause;
  } else if (j.codeDefect >= $vars.cfgCodeCause && j.fixInCode >= $vars.cfgCodeFix && (!asked || g.app_normal >= $vars.cfgCodeScreen)) {
    lane = "code";
    why = "Jev code_defect " + r2(j.codeDefect) + ", fix_in_code " + r2(j.fixInCode)
      + (asked ? ", Gemini app_normal " + r2(g.app_normal) : ", Gemini not asked");
  }

  // Claude model (code lane only).
  let model = "";
  let maxTurns = 0;
  let modelReason = "";
  if (lane === "code") {
    const simple = j.bigChange < $vars.cfgSimpleMaxBig && j.investigate < $vars.cfgSimpleMaxInvestigate;
    model = simple ? $vars.cfgSimpleModel : $vars.cfgComplexModel;
    maxTurns = simple ? $vars.cfgSimpleTurns : $vars.cfgComplexTurns;
    modelReason = model + ": complexity " + r2(j.complexity) + ", chance of a larger change " + r2(j.bigChange) + ", needs investigation " + r2(j.investigate);
  }

  const jevText = "is_real " + r2(j.isReal) + "; ui_step " + r2(j.uiStep) + "; text_enough " + r2(j.textEnough)
    + "; cause: credentials " + r2(j.credentials) + ", infrastructure " + r2(j.infrastructure) + ", code_defect " + r2(j.codeDefect)
    + "; fix_in_code " + r2(j.fixInCode) + "; fix_complexity " + r2(j.complexity) + "; needs_investigation " + r2(j.investigate);
  const screenText = asked
    ? "login_or_password_expired " + r2(g.login_or_password_expired) + ", error_page " + r2(g.error_page) + ", app_normal " + r2(g.app_normal)
    : (!onScreen ? "not asked: ui_step " : shot.found ? "screenshot could not be opened: ui_step " : "no screenshot in the robot log: ui_step ") + r2(j.uiStep) + ", text_enough " + r2(j.textEnough);

  const logTail         = $vars.buildJev.output.logTail;
  return {
    lane: lane,
    model: model,
    maxTurns: maxTurns,
    modelReason: modelReason,
    verdicts: { jev: a, gemini: asked ? gem : null, laneReason: why },
    evidence: {
      process: ev.processName,
      jobKey: ev.jobKey,
      error: ev.error,
      logTail: logTail,
      // First what matters to the person: this may be a fault that is already being handled.
      jev: ($vars.handled.output.hint ? $vars.handled.output.hint + "\n" : "") + jevText,
      screen: screenText,
      reasons: "Lane " + lane + ": " + why + (modelReason ? ". Model " + modelReason : ""),
      screenshot: asked ? $vars.shotLink : shot.found ? shot.path + " in bucket " + shot.bucket : "none in the robot log",
    },
    // Inputs of the uipath-autofix caller (all strings); the log tail keeps its newest 4,000 characters.
    dispatchBody: {
      job_key: ev.jobKey,
      process_key: ev.processKey,
      decided_action: "fix",
      decided_model: model,
      info: clean(ev.error).slice(0, 20000),
      log_tail: clean(logTail).slice(-4000),
      triage_notes: "Jev: " + jevText + "\nScreen (Gemini): " + screenText + "\nModel: " + modelReason,
      pr_branch: "fix/" + ev.jobKey,
    },
  };

  // Personal data and credentials never go to GitHub, where every input is printed in the run log.
  // The same patterns as scripts/lib/scrub.mjs in uipath-autofix. GUIDs are job and trace keys: kept.
  function clean(text: string): string {
    const guids: string[] = [];
    return String(text)
      .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, "[REDACTED_JWT]")
      .replace(/\bsk-ant-[A-Za-z0-9_-]{10,}/g, "[REDACTED_ANTHROPIC_KEY]")
      .replace(/\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/g, "[REDACTED_GITHUB_TOKEN]")
      .replace(/\b(UIPATH_CLIENT_SECRET|UIPATH_ACCESS_TOKEN|UIPATH_REFRESH_TOKEN|TYPESAFE_API_KEY|ANTHROPIC_API_KEY)\s*[=:]\s*\S+/g, "$1=[REDACTED]")
      .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, (g) => "\u0001G" + (guids.push(g) - 1) + "\u0001")
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[EMAIL]")
      .replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[NATIONAL-ID]")
      .replace(/\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g, "[IBAN]")
      .replace(/\b\d(?:[ -]?\d){12,18}\b/g, "[CARD]")
      .replace(/\+\d[\d ().-]{7,14}\d/g, "[PHONE]")
      .replace(/\u0001G(\d+)\u0001/g, (_, i) => guids[Number(i)] || "");
  }
}

function script_findOwner($vars: FlowVars) {
  const lane = $vars.route.output.lane;
  const column = lane === "infra" ? "platformOwner" : lane === "creds" ? "credentialsOwner" : "codeReviewer";
  // Jev's pick counts only for a mapped application and from cfgAppPick up.
  const answer = $vars.askJev.output.answers.app;
  const picked = $vars.buildJev.output.apps.find((x) => answer && x.key === answer.choice);
  const appProbability = picked ? answer.probabilities[picked.key] : 0;
  const app = picked && appProbability >= $vars.cfgAppPick ? picked.name : "";
  const all = $vars.configOf.output.results;
  // An unsure fault often does not name its application. It can still go to a person when all
  // applications of the process have the same code reviewer.
  const oneReviewer = all.every((r: any) => r.codeReviewer === all[0].codeReviewer);
  const rows = lane === "unsure" && app === "" && oneReviewer ? all.slice(0, 1) : all.filter((r: any) => r.appName === app);
  const row: any = rows.length === 1 ? rows[0] : {};
  const ownerEmail = row[column] || "";
  const repo = row.repo || "";
  return {
    app: app,
    appProbability: appProbability,
    ownerColumn: column,
    ownerEmail: ownerEmail,
    matches: rows.length,
    ownerMissing: ownerEmail === "",
    repo: repo,
    baseBranch: row.baseBranch || "main",
    // Only a code fix needs the repository.
    repoMissing: !/^[\w.-]+\/[\w.-]+$/.test(repo),
  };
}

function script_readEvent($vars: FlowVars) {
  // Anyone who knows the webhook address can send a message, so nothing in it is trusted: it only
  // says which job to look up. A message that cannot be read looks up a job that does not exist.
  let e = Object.create(null);
  try { e = JSON.parse($vars.eventBody) || e; } catch (x) { /* not JSON: e stays empty */ }
  const job = e.Job || {};
  const release = job.Release || {};
  const key = String(job.Key || "");
  const folder = String(e.OrganizationUnitId || "");
  return {
    jobKey: /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(key) ? key.toLowerCase() : "00000000-0000-0000-0000-000000000000",
    folderId: /^\d{1,15}$/.test(folder) ? folder : "0",
    // Used only for a replay, where the job does not exist in Orchestrator.
    processName: String(release.Name || ""),
    processKey: String(release.ProcessKey || ""),
    error: String(job.Info || ""),
    faultedAt: String(job.EndTime || e.Timestamp || ""),
  };
}

function script_fault($vars: FlowVars) {
  const ev = $vars.readEvent.output;
  const replay = $vars.replayed === true;
  // Orchestrator's own record of the job, or null when there is no such failed job.
  let job: any = null;
  if (!replay) {
    if ($vars.lookupJob?.error) {
      const problem = $vars.lookupJob?.output || {};
      const status = Number(problem.status || 0);
      // 400, 403 and 404: the message names a folder or job that does not exist for us.
      if (status !== 400 && status !== 403 && status !== 404) {
        throw new Error("Orchestrator did not return the job (" + (status || "no status") + "). " + String(problem.message || ""));
      }
    } else {
      job = $vars.lookupJob?.output.body.value[0] || null;
    }
  }
  const known = replay || (job !== null && job.State === "Faulted");
  const processName = replay ? ev.processName : known ? String(job.ReleaseName) : "";
  const processKey = replay ? ev.processKey : known ? String((job.Release && job.Release.ProcessKey) || job.ReleaseName) : "";
  let error = String(replay ? ev.error : known ? job.Info || "Orchestrator has no error text for this job." : "");
  // Webhooks send the text escaped a second time, on one line.
  if (error.indexOf("\n") < 0 && /\\r\\n|\\n/.test(error)) {
    error = error.replace(/\\r\\n|\\n|\\r/g, "\n").replace(/\\"/g, '"').replace(/\\\\/g, "\\");
  }
  const time = Date.parse(replay ? ev.faultedAt : known ? String(job.EndTime) : "");
  const end = isNaN(time) ? Date.now() : time;
  const quoted = "'" + processName.replace(/'/g, "''") + "'";
  return {
    known: known,
    jobKey: ev.jobKey,
    jobId: known && !replay ? Number(job.Id) : 0,
    folderId: ev.folderId,
    processName: processName,
    processKey: processKey,
    error: error,
    faultedAt: new Date(end).toISOString(),
    faultsFilter: "State eq 'Faulted' and ReleaseName eq " + quoted
      + " and EndTime le " + new Date(end).toISOString() + " and EndTime ge " + new Date(end - 7 * 864e5).toISOString(),
    tasksFilter: "Status ne 'Completed' and contains(Title, " + quoted + ")",
  };
}

function script_compare($vars: FlowVars) {
  const f = $vars.fault.output;
  // The part of an error that stays the same when the fault comes back: the exception and the
  // workflow activities, without ids, dates, times and long numbers. Short numbers stay, because
  // HTTP 401 and HTTP 503 are different faults.
  const essence = (info: string) => {
    const lines = info.split(/\r?\n/);
    const exception = lines.find((l) => /^\s*[A-Za-z_][\w.`]*(Exception|Error)\b[^:]*:/.test(l));
    const frames = lines.filter((l) => /^\s*at [^\s"(][^"(]*"[^"]*"\s*$/.test(l));
    const key = exception === undefined ? frames : [exception].concat(frames);
    return key.length > 0 ? key.join("\n") : info;
  };
  const stable = (info: string) => essence(info).toLowerCase()
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "<id>")
    .replace(/\d{4}-\d{2}-\d{2}([t ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?)?z?/g, "<date>")
    .replace(/\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b/g, "<date>")
    .replace(/\b\d{1,2}:\d{2}(:\d{2}(\.\d+)?)?\b/g, "<time>")
    .replace(/\b0x[0-9a-f]+\b/g, "<hex>")
    .replace(/\d{4,}/g, "<n>")
    .replace(/\s+/g, " ").trim().slice(0, 500);
  // The fault number: equal faults of one process get the same one. It is in every task title.
  const numberOf = (info: string) => {
    const text = f.processName + "\n" + stable(info);
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
    return ("000000" + h.toString(36)).slice(-6);
  };
  const quarter = (iso: string) => Math.floor(Date.parse(iso) / 9e5);

  const number = numberOf(f.error);
  const others = $vars.readFaults.output.body.value
    .filter((j: any) => j.Key !== f.jobKey && j.EndTime)
    .map((j: any) => ({ id: Number(j.Id), end: String(j.EndTime), info: String(j.Info || ""), number: numberOf(String(j.Info || "")) }));
  const open: string[] = $vars.readTasks.output.body.value
    .map((t: any) => (/\(#([0-9a-z]{6})\)\s*$/.exec(String(t.Title)) || ["", ""])[1])
    .filter((n: string) => n !== "");

  // Same burst: failed earlier in the same quarter of an hour. The first one in a quarter goes on.
  const now = Date.parse(f.faultedAt);
  const burst = others.filter((o: any) => quarter(o.end) === quarter(f.faultedAt)
    && (Date.parse(o.end) < now || (Date.parse(o.end) === now && o.id < f.jobId)));
  const inBurst = burst.some((o: any) => o.number === number);
  const withSomeone = open.indexOf(number) >= 0;

  // Differently worded faults that Jev may compare with: one example per fault number, from this
  // burst or with an open task. Only the full error texts tell them apart, not the task titles.
  const seen: string[] = [];
  const candidates = burst.concat(others.filter((o: any) => open.indexOf(o.number) >= 0))
    .filter((o: any) => o.number !== number && seen.indexOf(o.number) < 0 && seen.push(o.number) > 0)
    .slice(0, 5);
  const names = candidates.map((_: any, i: number) => "earlier_" + (i + 1));

  const firstLine = (f.error.split(/\r?\n/).find((l) => l.trim() !== "") || "no error text").trim()
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[EMAIL]").replace(/\s+/g, " ");
  const short = firstLine.length > 70 ? firstLine.slice(0, 69).trim() + "…" : firstLine;
  return {
    number: number,
    // Ends every task title. readTasks finds the open tasks of a process by it.
    title: f.processName + ", " + short + " (#" + number + ")",
    quiet: inBurst || withSomeone,
    reason: withSomeone ? "A task for this fault is still open." : inBurst ? "The same fault already failed in this quarter of an hour." : "",
    askSame: !inBurst && !withSomeone && $vars.cfgSameFault > 0 && candidates.length > 0,
    state: Object.assign({ process: f.processName, new_error: f.error.slice(0, 2000) },
      Object.fromEntries(candidates.map((c: any, i: number) => [names[i], c.info.slice(0, 2000)]))),
    numbers: Object.fromEntries(candidates.map((c: any, i: number) => [names[i], c.number])),
    questions: Object.fromEntries(names.map((n: string) => [n, {
      type: "noul",
      instructions: "`new_error` and `" + n + "` come from two runs of the same robot process. Do both runs fail because of the same underlying problem, so that solving it once would stop both errors?",
      criteria: {
        true: "One problem explains both errors, even when the wording, the step or the values differ. Example: the same system is down, the same password has expired, or the same line of code fails.",
        false: "They are separate problems that each need their own solution, even when the error type or the wording is alike. Example: the same exception at two unrelated steps.",
      },
    }])),
  };
}

function script_handled($vars: FlowVars) {
  const c = $vars.compare.output;
  // Without an answer from Jev the fault counts as a new one.
  const answers = c.askSame && !$vars.askSameFault?.error && $vars.askSameFault?.output ? $vars.askSameFault.output.answers || {} : {};
  const closest = Object.keys(answers).reduce((top, k) => (Number(answers[k].noul) || 0) > top.p ? { p: Number(answers[k].noul), fault: c.numbers[k] } : top, { p: 0, fault: "" });
  // Three outcomes. Staying quiet tells nobody, so it needs a clear yes. In between, the fault goes
  // on as usual and its task says which fault it may belong to.
  const on = $vars.cfgSameFault > 0;
  const same = on && closest.p >= $vars.cfgSameFault;
  const maybe = on && !same && closest.p >= $vars.cfgMaybeSame;
  return {
    quiet: c.quiet || same,
    reason: c.quiet ? c.reason : same ? "Jev: the same problem as fault #" + closest.fault + ", which is already being handled (" + closest.p + ")." : "",
    hint: maybe && !c.quiet ? "Possibly the same problem as fault #" + closest.fault + " (" + closest.p + "). If that one has a task, look there first." : "",
  };
}

function script_runResult($vars: FlowVars) {
  // The fix Action names an artifact after its result: result-pr-25, result-issue-18,
  // result-comment-7 or result-merged-12. None means that it failed, was stopped or was skipped.
  const repo = "https://github.com/" + $vars.findOwner.output.repo;
  const hits = $vars.readArtifacts.output.body.artifacts
    .map((a: any) => ({ at: Date.parse(a.created_at) || 0, m: /^result-(pr|issue|comment|merged)-(\d+)$/.exec(String(a.name)) }))
    .filter((a: any) => a.m !== null)
    .sort((a: any, b: any) => b.at - a.at);
  const kind = hits.length > 0 ? hits[0].m[1] : "none";
  const number = hits.length > 0 ? Number(hits[0].m[2]) : 0;
  return {
    kind: kind,
    number: number,
    url: kind === "none" ? "" : repo + (kind === "issue" ? "/issues/" : "/pull/") + number,
  };
}

function script_rejectNote($vars: FlowVars) {
  const notes = String($vars.mergeApproval.output.mergenotes || "").trim();
  return { body: JSON.stringify({ body: notes === "" ? "Rejected without notes." : "Rejected:\n\n" + clean(notes) }) };
  // Personal data and credentials never go to GitHub, where every input is printed in the run log.
  // The same patterns as scripts/lib/scrub.mjs in uipath-autofix. GUIDs are job and trace keys: kept.
  function clean(text: string): string {
    const guids: string[] = [];
    return String(text)
      .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, "[REDACTED_JWT]")
      .replace(/\bsk-ant-[A-Za-z0-9_-]{10,}/g, "[REDACTED_ANTHROPIC_KEY]")
      .replace(/\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/g, "[REDACTED_GITHUB_TOKEN]")
      .replace(/\b(UIPATH_CLIENT_SECRET|UIPATH_ACCESS_TOKEN|UIPATH_REFRESH_TOKEN|TYPESAFE_API_KEY|ANTHROPIC_API_KEY)\s*[=:]\s*\S+/g, "$1=[REDACTED]")
      .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, (g) => "\u0001G" + (guids.push(g) - 1) + "\u0001")
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[EMAIL]")
      .replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[NATIONAL-ID]")
      .replace(/\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g, "[IBAN]")
      .replace(/\b\d(?:[ -]?\d){12,18}\b/g, "[CARD]")
      .replace(/\+\d[\d ().-]{7,14}\d/g, "[PHONE]")
      .replace(/\u0001G(\d+)\u0001/g, (_, i) => guids[Number(i)] || "");
  }
}

function script_explain($vars: FlowVars) {
  // Everything that would otherwise end in silence comes here: one task, for the person who can
  // act on it. The order matters: what happened last counts.
  const f = $vars.fault?.output || $vars.readEvent?.output || {};
  const run = $vars.dispatch?.output && $vars.dispatch?.output.body ? $vars.dispatch?.output.body : {};
  const result = $vars.runResult?.output || {};
  const pr = $vars.pr || {};
  const owner = $vars.findOwner?.output || {};
  const evidence = $vars.route?.output ? $vars.route?.output.evidence : {};
  const title = $vars.compare?.output && $vars.compare?.output.title ? $vars.compare?.output.title : f.processName || "unknown process";
  const contact = $vars.cfgContact;
  const reviewer = owner.ownerEmail || contact;
  // An HTTP step keeps its error details in output, every other step in error.
  const says = (error: any, output: any) => {
    const e = error && typeof error === "object" ? error : output || {};
    // The connector wraps a service's own words: "Received failure from vendor system", "HTTP Status: 409 - ...".
    return [e.status, e.message, e.detail]
      .filter((x) => x !== undefined && x !== null && x !== "" && x !== "Received failure from vendor system")
      .map((x) => String(x).replace(/^HTTP Status: \d+ - /, "")).join(" · ").slice(0, 900);
  };
  const steps: [string, any, any][] = [
    ["Looking up the job in Orchestrator", $vars.fault?.error, null],
    ["Reading the earlier faults from Orchestrator", $vars.readFaults?.error, $vars.readFaults?.output],
    ["Reading the open tasks from Orchestrator", $vars.readTasks?.error, $vars.readTasks?.output],
    ["Comparing the fault with earlier ones", $vars.compare?.error, null],
    ["Reading the setup of the process from Data Fabric (FaultTriageConfig)", $vars.configOf?.error, null],
    ["Reading the robot log from Orchestrator", $vars.getLogs?.error, $vars.getLogs?.output],
    ["Looking for the screenshot in the robot log", $vars.findShot?.error, null],
    ["Preparing the question for Jev", $vars.buildJev?.error, null],
    ["Asking Jev", $vars.askJev?.error, null],
    ["Asking Gemini about the screenshot", $vars.askGemini?.error, $vars.askGemini?.output],
    ["Reading the answers of Jev and Gemini", $vars.route?.error, null],
    ["Finding the owner and the repository", $vars.findOwner?.error, null],
    ["Starting the fix Action on GitHub", $vars.dispatch?.error, $vars.dispatch?.output],
    ["Waiting for the fix Action on GitHub", $vars.waitRun?.error, null],
    ["Reading the result of the fix Action", $vars.readArtifacts?.error, $vars.readArtifacts?.output],
    ["Reading the pull request", $vars.readPr?.error, $vars.readPr?.output],
    ["Posting your notes on the pull request", $vars.commentReject?.error, $vars.commentReject?.output],
    ["Closing the pull request", $vars.closePr?.error, $vars.closePr?.output],
  ];
  const broken = steps.find((s) => Boolean(s[1]));

  let ask = "";
  let what = "";
  let link = run.html_url || "";
  let to = reviewer;
  if (broken) {
    ask = "FaultTriage stopped";
    what = "FaultTriage could not finish, so this fault needs you.\nStep: " + broken[0] + "\nProblem: " + (says(broken[1], broken[2]) || "no details");
    link = pr.url || link;
    to = contact;
  } else if ($vars.merge?.error || ($vars.merge?.output && $vars.merge?.output.body)) {
    ask = "Not merged";
    what = "You approved pull request #" + pr.number + ", but GitHub did not merge it: " + ($vars.merge?.error ? says($vars.merge?.error, $vars.merge?.output) : "no confirmation")
      + "\nIf it changed after you approved it, look at the new changes first, then merge or close it on GitHub.";
    link = pr.url;
  } else if (result.kind === "issue") {
    ask = "Read the diagnosis";
    what = "The fix Action found no fix that passes the checks. The diagnosis is in issue #" + result.number + ".";
    link = result.url;
  } else if (result.kind === "merged") {
    ask = "Fixed, but the fault is back";
    what = "The fix for this fault, pull request #" + result.number + ", is already merged, but the job still failed. Check that the new version is published and that the process uses it. If it is, the fix was not enough.";
    link = result.url;
  } else if (result.kind === "none") {
    ask = "No result from the fix Action";
    what = $vars.runEnded === true
      ? "The fix Action ended without a pull request, an issue or a comment. It failed, was stopped, is switched off or reached its daily limit. The run says which."
      : "The fix Action has not finished after 12 hours.";
  } else if (owner.ownerMissing) {
    ask = "Add the owner";
    const at = "process " + f.processName + ", application " + owner.app;
    what = (!owner.app
      ? "It is not clear which application of process " + f.processName + " failed, so FaultTriage could not pick an owner from FaultTriageConfig. If an application is missing there, add it. If not, describe it better in appDescription."
      : owner.matches === 1
        ? "FaultTriageConfig has no " + owner.ownerColumn + " for " + at + "."
        : "FaultTriageConfig has " + owner.matches + " rows for " + at + ". It needs exactly one.")
      + "\nNobody else was told about this fault.";
    to = contact;
  } else if ($vars.route?.output.lane === "code" && owner.repoMissing) {
    ask = "Add the repository";
    what = "This is a fault in the code, but FaultTriageConfig has " + (owner.repo ? "the repository \"" + owner.repo + "\"" : "no repository") + " for process " + f.processName + ", application " + owner.app + ". It must look like owner/name. No fix was started.";
    to = contact;
  } else {
    ask = "Decide what to do";
    what = "The evidence does not say clearly whether this is a problem with the system, the sign-in or the code. No fix was started.";
  }
  return {
    to: to,
    title: ask + ": " + title,
    what: what,
    link: link || "",
    process: f.processName || "",
    application: owner.app || "",
    jobKey: f.jobKey || "",
    jobError: f.error || "",
    logTail: evidence.logTail || ($vars.buildJev?.output ? $vars.buildJev?.output.logTail : "") || "",
    jev: evidence.jev || "",
    screen: evidence.screen || "",
    reasons: evidence.reasons || "",
    lane: $vars.route?.output ? $vars.route?.output.lane : "",
    verdicts: $vars.route?.output ? $vars.route?.output.verdicts : {},
    pullRequestUrl: pr.url || "",
  };
}

function script_configList($vars: FlowVars) {
  const rows = $vars.configRows.output.results;
  if (!Array.isArray(rows)) throw new Error("FaultTriageConfig returned no list.");
  // A cell that only looks filled counts as empty.
  const text = (x: any) => String(x === undefined || x === null ? "" : x).trim();
  return { results: rows.map((r: any) => ({
    appName: text(r.appName), appDescription: text(r.appDescription), platformOwner: text(r.platformOwner), credentialsOwner: text(r.credentialsOwner),
    codeReviewer: text(r.codeReviewer), repo: text(r.repo), baseBranch: text(r.baseBranch),
  })) };
}
