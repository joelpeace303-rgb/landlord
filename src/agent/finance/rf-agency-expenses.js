/* Agent and finance: Expenses uses the same page as the landlord (period picker, Add expense, Where your rent goes), for one landlord at a time. */
(function(){
  window.renderAgentExpenses=function(){
    if(typeof expensesLandlordId==='undefined'||!expensesLandlordId||!DATA.landlords.some(function(l){ return l.id===expensesLandlordId; })) expensesLandlordId=(DATA.landlords[0]||{}).id;
    return window.renderLandlordExpenses(expensesLandlordId);
  };
})();
