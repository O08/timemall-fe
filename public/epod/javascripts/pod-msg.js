import "/common/javascripts/import-jquery.js";
import { createApp } from "vue";
import Pagination  from "/common/javascripts/pagination-vue.js";
import Auth from "/estudio/javascripts/auth.js"

import {EventFeedScene} from "/common/javascripts/tm-constant.js";
import EventFeed from "/common/javascripts/compoent/event-feed-compoent.js";
import {ImageAdaptiveComponent} from '/common/javascripts/compoent/image-adatpive-compoent.js'; 

import FriendListCompoent from "/common/javascripts/compoent/private-friend-list-compoent.js"
import Ssecompoent from "/common/javascripts/compoent/sse-compoent.js";
const RootComponent = {
    data() {
        return {
        }
    },
    methods: {

        explainMsgTypeV(biz){
            if(biz=='millstone') return "技能商品履约消息";
            if(biz=='plan') return "单品消息";
            return "未知业务";
        },
        generateLinkV(feed){
            if(feed.biz=="millstone") return "/epod/gig-order-requirement?workflow_id=" + feed.workFlowId;
            if(feed.biz=="plan") return "/epod/packages-order-deliver?id=" + feed.workFlowId;
        }
         
    }
}
const app = createApp(RootComponent);
app.mixin(Pagination);
app.mixin(new Auth({need_permission : true}));
app.mixin(new EventFeed({need_fetch_event_feed_signal : true,
    need_fetch_mutiple_event_feed : true,
    scene: EventFeedScene.POD}));
app.mixin(ImageAdaptiveComponent);
app.config.compilerOptions.isCustomElement = (tag) => {
    return tag.startsWith('content')
}
app.mixin(new FriendListCompoent({need_init: true}));

app.mixin(
    new Ssecompoent({
        sslSetting:{
            need_init: true,
            onMessage: (e)=>{
                msgPage.onMessageHandler(e); //  source: FriendListCompoent
            }
        }
    })
);
const msgPage = app.mount('#app');
window.pMsg= msgPage;


 // Enable popovers 
 $('[data-bs-toggle="popover"]').popover();

 $(function(){
	$(".tooltip-nav").tooltip();
});