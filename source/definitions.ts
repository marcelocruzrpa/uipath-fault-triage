// Pinned node definitions, as the product wrote them. Not edited by hand.
export const decisionV1_4Definition = {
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

export const v2V2_7Definition = {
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

export const evaluateSystemOneV1_0_0Definition = {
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

export const switchV1_4Definition = {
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

export const quickFormV1_9Definition = {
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

export const DEFS = [decisionV1_4Definition, v2V2_7Definition, evaluateSystemOneV1_0_0Definition, switchV1_4Definition, quickFormV1_9Definition];
