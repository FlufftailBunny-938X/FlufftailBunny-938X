(async function(){
    /* Currently being worked on.
    var pastebin_api_key = "5jEkT5mVksYK-jsz4-EJqxYVxwfcdFbp";

    var login_user = async function(username, password){
        var fm = new FormData();
        fm.set("api_dev_key", pastebin_api_key);
        fm.set("api_user_name", username);
        fm.set("api_user_password", password);
        var promise = new Promise(async (resolve, reject)=>{
            var xmlreq = new XMLHttpRequest();
            xmlreq.responseType = "text";
            xmlreq.onabort = ()=>{
                resolve("");
            };
            xmlreq.onload = ()=>{
                var res = xmlreq.responseText;
                if (xmlreq.status != 200)
                {
                    resolve("");
                    return;
                }
                resolve(res);
            };
            xmlreq.onerror = ()=>{
                resolve("");
            }
            xmlreq.open("POST", "https://pastebin.com/api/api_login.php", true);
            xmlreq.send(fm);
        });
        return await promise;
    };
    */
})();