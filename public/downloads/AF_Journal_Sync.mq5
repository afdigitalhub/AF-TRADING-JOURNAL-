//+------------------------------------------------------------------+
//|                                              AF_Journal_Sync.mq5 |
//|   Sends your MT5 trades to AF Trading Journal automatically.      |
//|   Your MT5 password is never used or sent. Nothing here trades.   |
//+------------------------------------------------------------------+
#property copyright   "AF Trading Journal — Adonle Fameye"
#property link        "https://af-trading-journal.onrender.com"
#property version     "1.00"
#property description "Records every closed and open trade on this account (manual, phone or bot) in AF Trading Journal."
#property description "Paste your connection key from the journal: Settings > MT5 connection."

input string JournalKey  = "";                                         // Connection key (from Settings > MT5 connection)
input string JournalUrl  = "https://af-trading-journal.onrender.com";  // Journal address
input int    HistoryDays = 30;                                         // First sync: how many days of history to send
input int    SyncSeconds = 30;                                         // How often to sync (seconds)

string   gVar;           // remembers the last synced time for this account
datetime gLastOk = 0;
string   gStatus = "connecting - first sync within a few seconds";
int      gImported = 0;

//+------------------------------------------------------------------+
int OnInit()
  {
   if(StringLen(JournalKey) < 20 || StringFind(JournalKey, "afj_") != 0)
     {
      Alert("AF Journal Sync: paste your connection key in the Inputs tab (it starts with afj_).");
      return(INIT_PARAMETERS_INCORRECT);
     }
   gVar = "AFJ_SYNC_" + IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN));
   int every = SyncSeconds < 10 ? 10 : SyncSeconds;
   EventSetTimer(every);
   Show();
   return(INIT_SUCCEEDED);
  }
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
  {
   EventKillTimer();
   Comment("");
  }
//+------------------------------------------------------------------+
void OnTimer()   { Sync(); }
void OnTick()    { }
//+------------------------------------------------------------------+
void Show()
  {
   string last = gLastOk > 0 ? TimeToString(gLastOk, TIME_DATE | TIME_MINUTES) : "not yet";
   Comment("AF Journal Sync  |  ", gStatus, "\nLast successful sync: ", last, "  |  Trades added this session: ", gImported);
  }
//+------------------------------------------------------------------+
string J(string s)
  {
   string r = s;
   StringReplace(r, "\\", "\\\\");
   StringReplace(r, "\"", "\\\"");
   StringReplace(r, "\n", " ");
   StringReplace(r, "\r", " ");
   StringReplace(r, "\t", " ");
   return("\"" + r + "\"");
  }
string D(double v, int d) { return(DoubleToString(v, d)); }
string L(long v)          { return(IntegerToString(v)); }
//+------------------------------------------------------------------+
//| Broker time -> UTC seconds                                        |
//+------------------------------------------------------------------+
long Offset()
  {
   long off = (long)(TimeTradeServer() - TimeGMT());
   return((long)MathRound(off / 900.0) * 900);
  }
//+------------------------------------------------------------------+
string gSyms[];
void AddSymbol(string s)
  {
   for(int i = 0; i < ArraySize(gSyms); i++)
      if(gSyms[i] == s)
         return;
   int n = ArraySize(gSyms);
   ArrayResize(gSyms, n + 1);
   gSyms[n] = s;
  }
string SpecJson(string s)
  {
   SymbolSelect(s, true);
   return("{\"symbol\":" + J(s) +
          ",\"contract\":" + D(SymbolInfoDouble(s, SYMBOL_TRADE_CONTRACT_SIZE), 6) +
          ",\"digits\":" + L(SymbolInfoInteger(s, SYMBOL_DIGITS)) +
          ",\"tick\":" + D(SymbolInfoDouble(s, SYMBOL_TRADE_TICK_SIZE), 10) +
          ",\"min\":" + D(SymbolInfoDouble(s, SYMBOL_VOLUME_MIN), 4) +
          ",\"step\":" + D(SymbolInfoDouble(s, SYMBOL_VOLUME_STEP), 4) +
          ",\"max\":" + D(SymbolInfoDouble(s, SYMBOL_VOLUME_MAX), 4) +
          ",\"base\":" + J(SymbolInfoString(s, SYMBOL_CURRENCY_BASE)) +
          ",\"quote\":" + J(SymbolInfoString(s, SYMBOL_CURRENCY_PROFIT)) + "}");
  }
//+------------------------------------------------------------------+
//| Builds one closed position from its deals                         |
//+------------------------------------------------------------------+
bool ClosedJson(ulong pid, long off, string &out, datetime &closeT)
  {
   if(!HistorySelectByPosition(pid))
      return(false);
   double inVol = 0, inSum = 0, outVol = 0, outSum = 0, profit = 0, comm = 0, fee = 0, swap = 0, sl = 0, tp = 0;
   datetime openT = 0;
   long dtype = -1, magic = 0;
   string sym = "", cmt = "";
   closeT = 0;
   int n = HistoryDealsTotal();
   for(int j = 0; j < n; j++)
     {
      ulong d = HistoryDealGetTicket(j);
      if(d == 0)
         continue;
      long entry = HistoryDealGetInteger(d, DEAL_ENTRY);
      double vol = HistoryDealGetDouble(d, DEAL_VOLUME);
      double pr  = HistoryDealGetDouble(d, DEAL_PRICE);
      comm   += HistoryDealGetDouble(d, DEAL_COMMISSION);
      fee    += HistoryDealGetDouble(d, DEAL_FEE);
      swap   += HistoryDealGetDouble(d, DEAL_SWAP);
      profit += HistoryDealGetDouble(d, DEAL_PROFIT);
      if(entry == DEAL_ENTRY_IN)
        {
         if(openT == 0)
           {
            openT = (datetime)HistoryDealGetInteger(d, DEAL_TIME);
            dtype = HistoryDealGetInteger(d, DEAL_TYPE);
            sym   = HistoryDealGetString(d, DEAL_SYMBOL);
            magic = HistoryDealGetInteger(d, DEAL_MAGIC);
            cmt   = HistoryDealGetString(d, DEAL_COMMENT);
            sl    = HistoryDealGetDouble(d, DEAL_SL);
            tp    = HistoryDealGetDouble(d, DEAL_TP);
            if(sl == 0 || tp == 0)
              {
               ulong ord = (ulong)HistoryDealGetInteger(d, DEAL_ORDER);
               if(ord > 0 && HistoryOrderSelect(ord))
                 {
                  if(sl == 0) sl = HistoryOrderGetDouble(ord, ORDER_SL);
                  if(tp == 0) tp = HistoryOrderGetDouble(ord, ORDER_TP);
                 }
              }
           }
         inSum += pr * vol;
         inVol += vol;
        }
      else
         if(entry == DEAL_ENTRY_OUT || entry == DEAL_ENTRY_INOUT || entry == DEAL_ENTRY_OUT_BY)
           {
            outSum += pr * vol;
            outVol += vol;
            datetime t = (datetime)HistoryDealGetInteger(d, DEAL_TIME);
            if(t > closeT) closeT = t;
           }
     }
   if(inVol <= 0 || outVol <= 0 || sym == "" || (dtype != DEAL_TYPE_BUY && dtype != DEAL_TYPE_SELL))
      return(false);
   AddSymbol(sym);
   out = "{\"id\":" + L((long)pid) + ",\"symbol\":" + J(sym) + ",\"type\":" + J(dtype == DEAL_TYPE_BUY ? "buy" : "sell") +
         ",\"volume\":" + D(inVol, 4) + ",\"open_time\":" + L((long)openT - off) + ",\"open_price\":" + D(inSum / inVol, 8) +
         ",\"close_time\":" + L((long)closeT - off) + ",\"close_price\":" + D(outSum / outVol, 8) +
         ",\"sl\":" + D(sl, 8) + ",\"tp\":" + D(tp, 8) + ",\"profit\":" + D(profit, 2) + ",\"commission\":" + D(comm, 2) +
         ",\"fee\":" + D(fee, 2) + ",\"swap\":" + D(swap, 2) + ",\"magic\":" + L(magic) + ",\"comment\":" + J(cmt) + "}";
   return(true);
  }
//+------------------------------------------------------------------+
//| Main sync                                                         |
//+------------------------------------------------------------------+
void Sync()
  {
   long off = Offset();
   ArrayResize(gSyms, 0);
   datetime last = GlobalVariableCheck(gVar) ? (datetime)GlobalVariableGet(gVar) : 0;
   datetime from = last > 0 ? (datetime)(last - 3600) : (datetime)(TimeCurrent() - HistoryDays * 86400);
   if(!HistorySelect(from, TimeCurrent() + 86400))
     {
      gStatus = "waiting for account history...";
      Show();
      return;
     }
   // 1) find positions closed in the window, and deposits / withdrawals
   ulong pids[];
   string flows = "";
   int total = HistoryDealsTotal();
   for(int i = 0; i < total; i++)
     {
      ulong t = HistoryDealGetTicket(i);
      if(t == 0)
         continue;
      long type = HistoryDealGetInteger(t, DEAL_TYPE);
      if(type == DEAL_TYPE_BALANCE)
        {
         double amt = HistoryDealGetDouble(t, DEAL_PROFIT);
         if(amt != 0)
            flows += (flows == "" ? "" : ",") + "{\"id\":" + L((long)t) + ",\"time\":" + L((long)HistoryDealGetInteger(t, DEAL_TIME) - off) +
                     ",\"amount\":" + D(amt, 2) + ",\"comment\":" + J(HistoryDealGetString(t, DEAL_COMMENT)) + "}";
         continue;
        }
      long entry = HistoryDealGetInteger(t, DEAL_ENTRY);
      if(entry != DEAL_ENTRY_OUT && entry != DEAL_ENTRY_INOUT && entry != DEAL_ENTRY_OUT_BY)
         continue;
      ulong pid = (ulong)HistoryDealGetInteger(t, DEAL_POSITION_ID);
      bool seen = false;
      for(int k = 0; k < ArraySize(pids); k++)
         if(pids[k] == pid) { seen = true; break; }
      if(!seen && ArraySize(pids) < 100)
        {
         int n = ArraySize(pids);
         ArrayResize(pids, n + 1);
         pids[n] = pid;
        }
     }
   // 2) build closed positions (skip ones still partly open)
   string closed = "";
   datetime maxClose = 0;
   for(int i = 0; i < ArraySize(pids); i++)
     {
      if(PositionSelectByTicket(pids[i]))
         continue;
      string js = "";
      datetime ct = 0;
      if(ClosedJson(pids[i], off, js, ct))
        {
         closed += (closed == "" ? "" : ",") + js;
         if(ct > maxClose) maxClose = ct;
        }
     }
   // 3) open positions with their floating result
   string open = "";
   for(int i = 0; i < PositionsTotal(); i++)
     {
      ulong tk = PositionGetTicket(i);
      if(tk == 0)
         continue;
      string sym = PositionGetString(POSITION_SYMBOL);
      AddSymbol(sym);
      open += (open == "" ? "" : ",") + "{\"id\":" + L(PositionGetInteger(POSITION_IDENTIFIER)) + ",\"symbol\":" + J(sym) +
              ",\"type\":" + J(PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY ? "buy" : "sell") +
              ",\"volume\":" + D(PositionGetDouble(POSITION_VOLUME), 4) + ",\"open_time\":" + L((long)PositionGetInteger(POSITION_TIME) - off) +
              ",\"open_price\":" + D(PositionGetDouble(POSITION_PRICE_OPEN), 8) + ",\"sl\":" + D(PositionGetDouble(POSITION_SL), 8) +
              ",\"tp\":" + D(PositionGetDouble(POSITION_TP), 8) + ",\"floating\":" + D(PositionGetDouble(POSITION_PROFIT), 2) +
              ",\"swap\":" + D(PositionGetDouble(POSITION_SWAP), 2) + ",\"magic\":" + L(PositionGetInteger(POSITION_MAGIC)) +
              ",\"comment\":" + J(PositionGetString(POSITION_COMMENT)) + "}";
     }
   // 4) symbol specifications so the journal can size and value trades correctly
   string specs = "";
   for(int i = 0; i < ArraySize(gSyms); i++)
      specs += (specs == "" ? "" : ",") + SpecJson(gSyms[i]);

   string body = "{\"v\":1,\"login\":" + J(L(AccountInfoInteger(ACCOUNT_LOGIN))) + ",\"server\":" + J(AccountInfoString(ACCOUNT_SERVER)) +
                 ",\"company\":" + J(AccountInfoString(ACCOUNT_COMPANY)) + ",\"currency\":" + J(AccountInfoString(ACCOUNT_CURRENCY)) +
                 ",\"balance\":" + D(AccountInfoDouble(ACCOUNT_BALANCE), 2) + ",\"equity\":" + D(AccountInfoDouble(ACCOUNT_EQUITY), 2) +
                 ",\"gmt_offset\":" + L(off) + ",\"symbols\":[" + specs + "],\"closed\":[" + closed + "],\"open\":[" + open +
                 "],\"balance_ops\":[" + flows + "]}";

   string resp;
   int code = Post(body, resp);
   if(code == 200)
     {
      gLastOk = TimeCurrent();
      int p = StringFind(resp, "\"created\":");
      if(p >= 0) gImported += (int)StringToInteger(StringSubstr(resp, p + 10, 6));
      // continue from the last closed position if we hit the batch limit, otherwise from now
      datetime next = ArraySize(pids) >= 100 && maxClose > 0 ? maxClose : TimeCurrent();
      GlobalVariableSet(gVar, (double)next);
      gStatus = "connected";
     }
   else
      if(code == 401)
         gStatus = "the connection key was not accepted - create a new one in Settings > MT5 connection";
   Show();
  }
//+------------------------------------------------------------------+
int Post(string body, string &resp)
  {
   char data[], result[];
   string rh;
   int n = StringToCharArray(body, data, 0, WHOLE_ARRAY, CP_UTF8);
   if(n > 0)
      ArrayResize(data, n - 1);
   string headers = "Content-Type: application/json\r\nX-AFJ-Key: " + JournalKey + "\r\n";
   string url = JournalUrl;
   if(StringSubstr(url, StringLen(url) - 1) == "/")
      url = StringSubstr(url, 0, StringLen(url) - 1);
   ResetLastError();
   int code = WebRequest("POST", url + "/api/mt5/sync", headers, 60000, data, result, rh);
   resp = CharArrayToString(result, 0, WHOLE_ARRAY, CP_UTF8);
   if(code == -1)
     {
      int err = GetLastError();
      if(err == 4014)
         gStatus = "allow the journal address: Tools > Options > Expert Advisors > Allow WebRequest > add " + url;
      else
         gStatus = "no internet connection to the journal yet (error " + IntegerToString(err) + "), retrying...";
     }
   else
      if(code != 200 && code != 401)
         gStatus = "journal replied " + IntegerToString(code) + ", retrying...";
   return(code);
  }
//+------------------------------------------------------------------+
