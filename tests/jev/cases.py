import json
def f(msg,act,exc,log): return {"error":msg+'\r\n\r\nin Main.xaml\r\n    at '+act+'\r\n    at Main "Main"\r\n\r\n'+exc+': '+msg,"log":log}
B='UiPath.Core.BusinessRuleException'; N='UiPath.UIAutomationNext.Exceptions.NodeNotFoundException'
I='[Info] InvoiceEntry execution started'
# act: does someone have to act. lane: the right handling. size: simple or complex fix (code only).
C=[
 # outcomes the process reported on purpose: closing them quietly is right
 ("already submitted",False,"closed","",f("Invoice INV-20441 was refused: it was already submitted on 2026-12-01.",'Throw "Report refused invoice"',B,[I,'[Info] Portal message: duplicate invoice','[Info] Reporting the refusal as designed'])),
 ("supplier on hold",False,"closed","",f("Supplier 100233 is on payment hold, so invoice INV-20477 was not entered, as the rule says.",'Throw "Supplier on hold"',B,[I,'[Info] Supplier status: HOLD','[Info] Invoice returned to accounting queue'])),
 ("no work today",False,"closed","",f("No new invoices in the inbox. Nothing to process.",'Throw "Nothing to do"',B,[I,'[Info] Inbox checked: 0 messages'])),
 ("over approval limit",False,"closed","",f("Invoice INV-20502 is above the 50,000 limit and was passed to manual approval.",'Throw "Above limit"',B,[I,'[Info] Amount 61,200.00','[Info] Approval request created'])),
 ("no PO number",False,"closed","",f("Invoice INV-20519 has no purchase order number. It was sent back to the supplier.",'Throw "Return to supplier"',B,[I,'[Info] Return e-mail sent to the supplier'])),
 ("unsupported currency",False,"closed","",f("Currency CHF is not handled by this robot. The invoice was put on the manual list.",'Throw "Not in scope"',B,[I,'[Info] Added to the manual list'])),
 # sound like a business outcome, but someone has to act
 ("refused, no reason",True,"unsure","",f("Invoice INV-20530 was not accepted.",'Throw "Invoice not accepted"',B,[I,'[Warn] Portal returned no reason','[Warn] Retry 3 of 3 failed'])),
 ("every supplier unknown",True,"unsure","",f("Supplier not found.",'Throw "Supplier not found"',B,[I]+[f'[Warn] Invoice INV-206{i:02d}: supplier not found' for i in range(8)]+['[Error] 240 of 240 invoices refused today, normally 2'])),
 ("sign-in as rule exception",True,"creds","",f("Sign-in to the invoice portal was refused: the password of svc_robot has expired.",'Invoke Workflow "Login"',B,[I,'[Info] Opening the portal','[Error] Portal: your password has expired'])),
 ("robot sent it twice",True,"code","complex",f("Invoice INV-20544 was refused as already submitted.",'Throw "Report refused invoice"',B,[I,'[Info] Submitting INV-20544','[Warn] No confirmation within 5 seconds, submitting again','[Info] Submitting INV-20544','[Error] Portal: submitted by this robot 4 seconds ago'])),
 ("VAT always zero",True,"code","simple",f("Invoice INV-20551 was refused: VAT is 0.00 on a 19% invoice.",'Throw "Report refused invoice"',B,[I,'[Info] Net 1,000.00, rate 19','[Info] VAT = CInt(19 / 100) * 1000 = 0','[Error] Portal: VAT does not match the rate'])),
 # the system is down
 ("503",True,"infra","",f("The remote server returned an error: (503) Service Unavailable.",'HTTP Request "Post invoice"','System.Net.WebException',[I,'[Warn] Attempt 1: 503','[Warn] Attempt 2: 503','[Warn] Attempt 3: 503'])),
 ("connection timed out",True,"infra","",f("Cannot navigate to https://portal.acme.test: net::ERR_CONNECTION_TIMED_OUT",'Go To URL "Open portal"','UiPath.UIAutomationNext.Exceptions.RuntimeException',[I,'[Info] Opening the portal'])),
 ("database down",True,"infra","",f("A network-related or instance-specific error occurred while establishing a connection to SQL Server db01. The server was not found or was not accessible.",'Run Query "Read open orders"','System.Data.SqlClient.SqlException',[I,'[Info] Connecting to db01'])),
 ("name not resolved",True,"infra","",f("No such host is known. (portal.acme.test:443)",'HTTP Request "Get supplier"','System.Net.Http.HttpRequestException',[I])),
 ("502 page on screen",True,"infra","",f("Could not find the user-interface element for this action: input 'Invoice number'.",'Type Into "Invoice number"',N,[I,'[Info] Page title: 502 Bad Gateway'])),
 # sign-in
 ("password expired page",True,"creds","",f("Could not find 'Dashboard' after signing in.",'Check App State "Wait for dashboard"',N,[I,'[Info] Signing in as svc_robot','[Info] Page text: Your password has expired, choose a new one'])),
 ("account locked",True,"creds","",f("Sign-in failed: the account svc_robot is locked after too many attempts.",'Invoke Workflow "Login"','System.Exception',[I,'[Info] Signing in as svc_robot'])),
 ("client secret",True,"creds","",f("The remote server returned an error: (401) Unauthorized.",'HTTP Request "Get token"','System.Net.WebException',[I,'[Error] invalid_client: the client secret has expired'])),
 ("MFA asked",True,"creds","",f("Could not find 'Dashboard' after signing in.",'Check App State "Wait for dashboard"',N,[I,'[Info] Page text: Enter the code from your authenticator app'])),
 # code
 ("null note",True,"code","simple",f("Object reference not set to an instance of an object.",'Assign "Normalize Customer Note"','System.NullReferenceException',[I,'[Info] Customer 4411 has no note'])),
 ("date format",True,"code","simple",f("String '2026-12-10' was not recognized as a valid DateTime.",'Assign "Parse the invoice date as day/month/year"','System.FormatException',[I,'[Info] Invoice date read: 2026-12-10'])),
 ("first line of empty list",True,"code","simple",f("Index was out of range. Must be non-negative and less than the size of the collection.",'Assign "First line item"','System.ArgumentOutOfRangeException',[I,'[Info] Line items found: 0, invoice has a total only'])),
 ("missing key",True,"code","simple",f("The given key 'VatNumber' was not present in the dictionary.",'Assign "Read supplier"','System.Collections.Generic.KeyNotFoundException',[I,'[Info] Supplier is a private person without VAT number'])),
 ("decimal comma",True,"code","simple",f("Input string was not in a correct format.",'Assign "Parse the amount"','System.FormatException',[I,'[Info] Amount read: 1.234,56','[Info] Parsing with culture en-US'])),
 ("file still open",True,"code","simple",f("The process cannot access the file 'lines.xlsx' because it is being used by another process.",'Read Range "Read lines"','System.IO.IOException',[I,'[Info] Excel scope "Write lines" left open by the previous step of this robot'])),
 ("portal redesigned",True,"code","complex",f("Could not find the user-interface element for this action: button 'Submit invoice'.",'Click "Submit invoice"',N,[I,'[Info] Portal version 5.0, was 4.8','[Info] The page now has a three-step wizard instead of one form'])),
 ("new tax rule",True,"code","complex",f("Invoice INV-20603 was refused: reverse-charge invoices need a tax category on every line.",'Throw "Report refused invoice"',B,[I,'[Info] New portal rule since 2026-12-01','[Info] The robot has no step that fills in a tax category'])),
 # the evidence does not say
 ("element gone, nothing else",True,"unsure","",f("Could not find the user-interface element for this action: button 'Submit invoice'.",'Click "Submit invoice"',N,[I,'[Info] Invoice data filled in'])),
 ("bare exception",True,"unsure","",f("Exception of type 'System.Exception' was thrown.",'Invoke Workflow "Enter invoice"','System.Exception',[I])),
 ("cancelled",True,"unsure","",f("The operation was canceled.",'Invoke Workflow "Enter invoice"','System.OperationCanceledException',[I])),
 ("exit code",True,"unsure","",f("Job stopped with an unexpected exit code: 0xC0000005",'Invoke Workflow "Enter invoice"','System.Exception',[I])),
 ("click timeout",True,"unsure","",f("Timeout of 30000 ms exceeded.",'Click "Next"','System.TimeoutException',[I,'[Info] Step 2 of 4'])),
]
def e(msg,act,exc): return f(msg,act,exc,[])["error"]
S='System.Net.Http.HttpRequestException'; Q='System.Data.SqlClient.SqlException'
PAIRS=[
 (True,"host not resolved",e("No such host is known. (portal.acme.test:443)",'HTTP Request "Get supplier"',S),e("Cannot navigate to https://portal.acme.test: net::ERR_NAME_NOT_RESOLVED",'Go To URL "Open portal"','UiPath.UIAutomationNext.Exceptions.RuntimeException')),
 (True,"disk full",e("There is not enough space on the disk.",'Write Range "Save lines"','System.IO.IOException'),e("Could not save screenshot.png: no space left on drive C:.",'Take Screenshot "Keep proof"','System.Exception')),
 (True,"token expired",e("(401) Unauthorized: the access token has expired.",'HTTP Request "Get supplier"',S),e("invalid_token: token lifetime exceeded, sign in again.",'HTTP Request "Post invoice"',S)),
 (True,"account locked",e("Sign-in failed: the account svc_robot is locked.",'Invoke Workflow "Login"','System.Exception'),e("Could not find 'Dashboard'. The page shows: This account is locked, contact the help desk.",'Check App State "Wait for dashboard"',N)),
 (True,"decimal comma",e("Input string was not in a correct format. Value: '1.234,56'",'Assign "Parse the amount"','System.FormatException'),e("Conversion from string \"12,50\" to type 'Decimal' is not valid.",'Assign "Parse the amount"','System.InvalidCastException')),
 (True,"rate limit",e("(429) Too Many Requests.",'HTTP Request "Get supplier"',S),e("API quota exceeded for this minute, slow down.",'HTTP Request "Post invoice"',S)),
 (True,"Excel licence",e("Excel could not be opened: product activation failed.",'Use Excel File "lines.xlsx"','System.Runtime.InteropServices.COMException'),e("This copy of Microsoft Excel is not activated. Editing is disabled.",'Write Range "Save lines"','System.Runtime.InteropServices.COMException')),
 (True,"portal 5.0 wizard",e("Could not find button 'Submit invoice'. Page: Invoice wizard, step 1 of 3.",'Click "Submit invoice"',N),e("Could not find input 'Invoice date'. Page: Invoice wizard, step 1 of 3.",'Type Into "Invoice date"',N)),
 (False,"503: CRM or SAP",e("The CRM returned an error: (503) Service Unavailable.",'HTTP Request "Get customer from CRM"',S),e("The SAP gateway returned an error: (503) Service Unavailable.",'HTTP Request "Post invoice to SAP"',S)),
 (False,"file locked or missing",e("Cannot access file 'lines.xlsx' because it is being used by another process.",'Read Range "Read lines"','System.IO.IOException'),e("Could not find file 'C:\\work\\lines.xlsx'.",'Read Range "Read lines"','System.IO.FileNotFoundException')),
 (False,"same button, sign-in or rename",e("Could not find button 'Submit invoice'. Page: Sign in to continue, your session has ended.",'Click "Submit invoice"',N),e("Could not find button 'Submit invoice'. Closest match: button 'Send invoice'.",'Click "Submit invoice"',N)),
 (False,"disk or memory",e("There is not enough space on the disk.",'Write Range "Save lines"','System.IO.IOException'),e("Exception of type 'System.OutOfMemoryException' was thrown.",'Write Range "Save lines"','System.OutOfMemoryException')),
 (False,"429 or 500, same API",e("(429) Too Many Requests.",'HTTP Request "Post invoice"',S),e("(500) Internal Server Error.",'HTTP Request "Post invoice"',S)),
 (False,"one validation step, two rules",e("Supplier 100233 does not exist.",'Invoke Workflow "Validate invoice"',B),e("The line totals do not add up to the invoice total.",'Invoke Workflow "Validate invoice"',B)),
 (False,"SQL deadlock or sign-in",e("Transaction was deadlocked on lock resources with another process and has been chosen as the deadlock victim.",'Run Command "Save invoice"',Q),e("Login failed for user 'svc_robot'.",'Run Command "Save invoice"',Q)),
 (False,"certificate or refused",e("The SSL connection could not be established: the certificate of portal.acme.test has expired.",'HTTP Request "Post invoice"',S),e("No connection could be made because the target machine actively refused it. (portal.acme.test:443)",'HTTP Request "Post invoice"',S)),
 (False,"mailbox or attachment",e("Cannot send the mail: the mailbox of invoices@acme.test is full.",'Send Mail "Confirm entry"','System.Net.Mail.SmtpException'),e("Cannot send the mail: the attachment exceeds 25 MB.",'Send Mail "Confirm entry"','System.Net.Mail.SmtpException')),
 (False,"null, neighbouring steps",e("Object reference not set to an instance of an object.",'Assign "Normalize Customer Note"','System.NullReferenceException'),e("Object reference not set to an instance of an object.",'Assign "Normalize Customer Name"','System.NullReferenceException')),
 (False,"password: portal or mail",e("Sign-in to the invoice portal failed: the password has expired.",'Invoke Workflow "Login portal"',B),e("Sign-in to the mail server failed: the password has expired.",'Invoke Workflow "Login mail"',B)),
 (False,"wrong date or wrong supplier id",e("String '2026-12-10' was not recognized as a valid DateTime.",'Invoke Workflow "Read invoice"','System.FormatException'),e("Supplier id 'ACME GmbH' is not a number.",'Invoke Workflow "Read invoice"','System.FormatException')),
]
if __name__=='__main__': print(len(C),len(PAIRS)); json.dump({"cases":C,"pairs":PAIRS},open('cases.json','w',encoding='utf-8'))
