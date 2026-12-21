// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider} from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
 apiKey: "AIzaSyAFeA394rOAhgLBjlVSkoF9-q77vT_ihnA",
  authDomain: "dreamai-1acb8.firebaseapp.com",
  projectId: "dreamai-1acb8",
  storageBucket: "dreamai-1acb8.firebasestorage.app",
  messagingSenderId: "798672868904",
  appId: "1:798672868904:web:c011fef394155d94c2071d"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig)
export const auth=getAuth(app)
export const googleProvider=new GoogleAuthProvider()